import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { postIngestionQueue, competitorIngestionQueue } from '@/lib/queue/queues';
import { CreatorModel } from '@/backend/models/creator.model';
import { extractCandidatesFromPost } from '@/backend/workers/lib/candidate-extraction';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';
import { getWorkerLogger } from '@/lib/utils/worker-logger';
import { UnipileService } from '@/backend/services/unipile.service';
import { CampaignExecutionService } from '@/backend/services/campaign-execution.service';
import { EmailWarmupService } from '@/backend/services/email-warmup.service';
import { BounceDetectionService } from '@/backend/services/bounce-detection.service';

const log = getWorkerLogger('cron-dispatcher');

/**
 * The Cron Dispatcher Worker handles two repeatable job types:
 *
 *  1. 'dispatch-daily-ingestion' (every 24 h)
 *     Queries all active MonitoredCreators and TrackedCompetitors and pushes
 *     them into the ingestion queues for fresh post data from Unipile.
 *
 *  2. 'dispatch-candidate-discovery' (default: every 30 min, configurable via
 *     CANDIDATE_DISCOVERY_CRON env var)
 *     Phase A — mines reactions & comments of viral posts (outlierScore >= 5)
 *     that have not yet been processed, enqueuing enrichment jobs to populate
 *     the CreatorCandidate table.
 *     Phase B — auto-promotes pending candidates whose score meets the
 *     configurable CANDIDATE_AUTO_PROMOTE_SCORE threshold into MonitoredCreator
 *     and queues their first post-ingestion job.
 */
export const processCronDispatcherJob = async (job: Job) => {
  if (job.name === 'dispatch-candidate-discovery') {
    return runCandidateDiscoveryAndPromotion(job);
  }

  if (job.name === 'dispatch-campaign-processing') {
    const service = new CampaignExecutionService();
    await service.processAll();
    return { success: true };
  }

  if (job.name === 'dispatch-linkedin-health-sync') {
    await UnipileService.syncAccountStatuses();
    return { success: true };
  }

  if (job.name === 'dispatch-email-warmup') {
    await EmailWarmupService.scheduleHourlyWarmupJobs();
    return { success: true };
  }

  if (job.name === 'dispatch-email-health-sync') {
    await BounceDetectionService.detectBounces();
    return { success: true };
  }


  // ── Default branch: daily ingestion dispatch ────────────────────────────────
  log.info('Daily ingestion dispatch started', { jobId: job.id });

  try {
    // Data Retention Cleanup
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    log.info('Starting data retention cleanup', { retentionCutoff: thirtyDaysAgo.toISOString() });

    try {
      const deletedResults = await prisma.viralFinderResult.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
      const deletedIngestionLogs = await prisma.ingestionAuditLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } },
      });
      const deletedAiLogs = await prisma.aiAuditLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } },
      });

      log.info('Data retention cleanup complete', {
        expiredViralResults: deletedResults.count,
        expiredIngestionLogs: deletedIngestionLogs.count,
        expiredAiLogs: deletedAiLogs.count,
      });
    } catch (cleanupError) {
      log.error('Data retention cleanup failed — continuing ingestion dispatch', {
        error: sanitizeLogErrorMessage(
          cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
        ),
      });
    }

    // A. Fetch and dispatch active monitored creators
    const activeCreators = await prisma.monitoredCreator.findMany({
      where: { isActive: true },
      select: { id: true, workspaceId: true },
    });

    log.info('Active creators found', { count: activeCreators.length });

    let creatorCount = 0;
    if (activeCreators.length > 0) {
      const creatorJobs = activeCreators.map((creator) => ({
        name: 'ingest-creator-posts-cron',
        data: {
          workspaceId: creator.workspaceId,
          creatorId: creator.id,
        },
      }));
      await postIngestionQueue.addBulk(creatorJobs);
      creatorCount = creatorJobs.length;
      log.info('Creator ingestion jobs dispatched', { count: creatorCount });
    } else {
      log.warn('No active creators found — ingestion skipped');
    }

    // B. Fetch and dispatch active tracked competitors
    const activeCompetitors = await prisma.trackedCompetitor.findMany({
      where: { isActive: true },
      select: { id: true, workspaceId: true },
    });

    log.info('Active competitors found', { count: activeCompetitors.length });

    let competitorCount = 0;
    if (activeCompetitors.length > 0) {
      const competitorJobs = activeCompetitors.map((comp) => ({
        name: 'ingest-competitor-posts-cron',
        data: {
          workspaceId: comp.workspaceId,
          competitorId: comp.id,
        },
      }));
      await competitorIngestionQueue.addBulk(competitorJobs);
      competitorCount = competitorJobs.length;
      log.info('Competitor ingestion jobs dispatched', { count: competitorCount });
    } else {
      log.warn('No active competitors found — ingestion skipped');
    }

    const result = { dispatchedCreators: creatorCount, dispatchedCompetitors: competitorCount };
    log.info('Daily ingestion dispatch complete', result);
    return result;
  } catch (error: unknown) {
    log.error('Daily ingestion dispatch failed', {
      jobId: job.id,
      error: sanitizeLogErrorMessage(error instanceof Error ? error.message : String(error)),
    });
    throw error;
  }
};

// ---------------------------------------------------------------------------
// Candidate Discovery & Auto-Promotion (every 30 min by default)
// ---------------------------------------------------------------------------

/**
 * Phase A: Mine interactions from scored viral posts → populate CreatorCandidate.
 * Phase B: Auto-promote pending candidates whose score >= CANDIDATE_AUTO_PROMOTE_SCORE.
 *
 * All queries are scoped to workspaceId (multi-tenancy requirement).
 * All auto-promotions write an immutable IngestionAuditLog entry.
 */
async function runCandidateDiscoveryAndPromotion(job: Job): Promise<{
  postsProcessed: number;
  candidatesPromoted: number;
}> {
  const runStart = Date.now();
  log.debug('Candidate discovery + promotion cycle started', { jobId: job.id });

  // ── Phase A: Interaction-based candidate extraction ────────────────────────
  const POSTS_PER_WORKSPACE = parseInt(
    process.env.CANDIDATE_POSTS_PER_CYCLE ?? '10',
    10
  );

  const workspaces = await prisma.workspace.findMany({
    select: { id: true },
  });

  let totalPostsProcessed = 0;

  for (const { id: workspaceId } of workspaces) {
    const viralPosts = await prisma.creatorPost.findMany({
      where: {
        workspaceId,
        outlierScore: { gte: 5.0 },
        candidateProcessed: false,
      },
      orderBy: { outlierScore: 'desc' },
      take: POSTS_PER_WORKSPACE,
    });

    if (viralPosts.length === 0) {
      continue;
    }

    log.info('Phase A — unprocessed viral posts found', {
      workspaceId,
      count: viralPosts.length,
    });

    for (const post of viralPosts) {
      try {
        const enqueued = await extractCandidatesFromPost({
          workspaceId,
          platformPostId: post.platformPostId,
          monitoredCreatorId: post.monitoredCreatorId,
          outlierScore: post.outlierScore,
        });

        await prisma.creatorPost.update({
          where: { id: post.id, workspaceId },
          data: { candidateProcessed: true },
        });

        totalPostsProcessed++;

        log.debug('Phase A — post processed successfully', {
          workspaceId,
          postId: post.id,
          platformPostId: post.platformPostId,
          outlierScore: post.outlierScore,
          enrichmentJobsEnqueued: enqueued,
        });
      } catch (err) {
        log.error('Phase A — failed to extract candidates for post', {
          workspaceId,
          postId: post.id,
          platformPostId: post.platformPostId,
          error: sanitizeLogErrorMessage(err instanceof Error ? err.message : String(err)),
        });
      }
    }
  }

  // ── Phase B: Auto-promote high-scoring candidates ─────────────────────────
  const AUTO_PROMOTE_THRESHOLD = parseInt(
    process.env.CANDIDATE_AUTO_PROMOTE_SCORE ?? '25',
    10
  );

  const pendingCandidates = await prisma.creatorCandidate.findMany({
    where: {
      status: 'pending',
      candidateScore: { gte: AUTO_PROMOTE_THRESHOLD },
    },
  });

  if (pendingCandidates.length > 0) {
    log.info('Phase B — pending candidates eligible for promotion', {
      count: pendingCandidates.length,
      threshold: AUTO_PROMOTE_THRESHOLD,
    });
  }

  let promotedCount = 0;

  for (const candidate of pendingCandidates) {
    try {
      const creator = await CreatorModel.upsertCreator({
        workspaceId: candidate.workspaceId,
        linkedinUrl: candidate.linkedinUrl,
        name: candidate.name || 'Unknown Candidate',
        tier: 'standard',
      });

      await prisma.creatorCandidate.update({
        where: { id: candidate.id, workspaceId: candidate.workspaceId },
        data: { status: 'approved' },
      });

      await postIngestionQueue.add('ingest-creator-posts', {
        workspaceId: candidate.workspaceId,
        creatorId: creator.id,
      });

      await prisma.ingestionAuditLog.create({
        data: {
          workspaceId: candidate.workspaceId,
          jobId: job.id ?? 'cron',
          pipelineType: 'candidate_auto_promote',
          status: 'success',
          postsIngested: 0,
        },
      });

      promotedCount++;

      log.info('Phase B — candidate promoted to MonitoredCreator', {
        candidateId: candidate.id,
        workspaceId: candidate.workspaceId,
        name: candidate.name,
        candidateScore: candidate.candidateScore,
        newMonitoredCreatorId: creator.id,
      });
    } catch (promoErr) {
      log.error('Phase B — failed to promote candidate', {
        candidateId: candidate.id,
        workspaceId: candidate.workspaceId,
        name: candidate.name,
        error: sanitizeLogErrorMessage(
          promoErr instanceof Error ? promoErr.message : String(promoErr)
        ),
      });
    }
  }

  const totalMs = Date.now() - runStart;

  if (totalPostsProcessed > 0 || promotedCount > 0) {
    log.info('Candidate discovery + promotion cycle finished', {
      jobId: job.id,
      totalPostsProcessed,
      candidatesPromoted: promotedCount,
      durationMs: totalMs,
    });
  } else {
    log.debug('Candidate discovery + promotion cycle finished (no items)', {
      jobId: job.id,
      durationMs: totalMs,
    });
  }

  return { postsProcessed: totalPostsProcessed, candidatesPromoted: promotedCount };
}


export const cronDispatcherWorker = new Worker(
  'cron-dispatcher',
  processCronDispatcherJob,
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 1,
  }
);
