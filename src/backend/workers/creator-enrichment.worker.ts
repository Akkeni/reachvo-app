import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { callFastAPI } from '@/lib/internal-api/client';
import { getWorkerLogger } from '@/lib/utils/worker-logger';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';
import { LinkedInSeederAccountModel } from '@/backend/models/seeder-rotation';

const log = getWorkerLogger('creator-enrichment');


interface CreatorEnrichmentJobData {
  workspaceId: string;
  linkedinUrl: string;
  name?: string;
  headline?: string;
  avatarUrl?: string;
  discoveredFromCreatorId?: string;
  discoveryReason: 'reposted_viral' | 'frequent_commenter' | 'manual';
  commentLikes: number;
  outlierScore: number;
}

interface FastAPIEnrichResponse {
  linkedin_url: string;
  name?: string;
  headline?: string;
  avatar_url?: string;
  followers_count: number;
  avg_engagement_rate: float;
  bio?: string;
  location?: string;
  raw_metadata?: unknown;
}

type float = number;

export const processCreatorEnrichmentJob = async (job: Job<CreatorEnrichmentJobData>) => {
  const {
    workspaceId,
    linkedinUrl,
    name,
    headline,
    avatarUrl,
    discoveredFromCreatorId,
    discoveryReason,
    commentLikes,
    outlierScore,
  } = job.data;

  log.info('Processing creator enrichment', { jobId: job.id, linkedinUrl, discoveryReason });

  try {
    // 1. Check if already monitored in this workspace
    const existingMonitored = await prisma.monitoredCreator.findFirst({
      where: { workspaceId, linkedinUrl },
    });
    if (existingMonitored) {
      log.info('Skipping enrichment — creator is already monitored', { workspaceId, linkedinUrl });
      return { status: 'ignored', reason: 'already_monitored' };
    }

    // 2. Check if already exists in candidates
    const existingCandidate = await prisma.creatorCandidate.findFirst({
      where: { workspaceId, linkedinUrl },
    });
    if (existingCandidate) {
      if (existingCandidate.status !== 'pending') {
        log.info('Skipping enrichment — candidate already processed with non-pending status', {
          workspaceId,
          linkedinUrl,
          status: existingCandidate.status
        });
        return { status: 'ignored', reason: `already_processed_status_${existingCandidate.status}` };
      }
      // If it exists and is pending, update comment likes and recalculate score if higher
      if (commentLikes > existingCandidate.commentLikes) {
        const baseScore = 10;
        const followerBonus =
          existingCandidate.followersCount > 100000
            ? 20
            : existingCandidate.followersCount > 50000
            ? 10
            : 0;
        const newScore =
          baseScore +
          Math.round(outlierScore * 2) +
          (commentLikes * 3) +
          followerBonus;

        await prisma.creatorCandidate.update({
          where: { id: existingCandidate.id },
          data: {
            commentLikes,
            candidateScore: newScore,
          },
        });
        log.info('Updated existing pending candidate score', {
          workspaceId,
          linkedinUrl,
          candidateId: existingCandidate.id,
          newScore
        });
        return { status: 'updated', id: existingCandidate.id };
      }
      log.debug('Skipping enrichment — existing pending candidate has higher or equal likes', {
        workspaceId,
        linkedinUrl
      });
      return { status: 'ignored', reason: 'existing_pending_with_higher_or_equal_likes' };
    }

    // Get the next rotated seeder account
    const seederAcc = await LinkedInSeederAccountModel.getNextSeederAccount();
    const headers: Record<string, string> = {};
    if (seederAcc) {
      headers['x-unipile-account-id'] = seederAcc.unipileAccountId;
    }

    // 3. Call FastAPI to enrich profile data
    log.debug('Fetching profile enrichment from FastAPI', { linkedinUrl });
    const enriched = await callFastAPI<FastAPIEnrichResponse>('/internal/creator/enrich', {
      linkedin_url: linkedinUrl,
    }, headers);

    const followersCount = enriched.followers_count || 0;
    const avgEngagementRate = enriched.avg_engagement_rate || 0.0;
    const profileName = enriched.name || name || 'Unknown Creator';
    const profileHeadline = enriched.headline || headline || '';
    const profileAvatar = enriched.avatar_url || avatarUrl || '';
    const bio = enriched.bio || '';
    const location = enriched.location || '';
    const rawMetadata = (enriched.raw_metadata || null) as Prisma.InputJsonValue;

    // 4. Validate thresholds (>5k followers, avg engagement rate >= 0.5% if calculated/available)
    const isBelowFollowers = followersCount < 5000;
    const isBelowEngagement = avgEngagementRate > 0.0 && avgEngagementRate < 0.005;

    if (isBelowFollowers || isBelowEngagement) {
      const reason = isBelowFollowers
        ? `followers_count_too_low_${followersCount}`
        : `engagement_rate_too_low_${avgEngagementRate}`;

      log.info('Candidate filtered out — saving as rejected to prevent duplicate fetches', {
        workspaceId,
        linkedinUrl,
        followersCount,
        avgEngagementRate,
        reason
      });

      const candidate = await prisma.creatorCandidate.create({
        data: {
          workspaceId,
          linkedinUrl,
          name: profileName,
          headline: profileHeadline,
          bio,
          avatarUrl: profileAvatar,
          location,
          rawMetadata,
          followersCount,
          avgEngagementRate,
          discoveredFromCreatorId,
          discoveryReason,
          candidateScore: 0,
          status: 'rejected',
          commentLikes,
        },
      });

      return { status: 'filtered_out', id: candidate.id, reason };
    }

    // 5. Calculate candidate score
    const baseScore = 10;
    const followerBonus = followersCount > 100000 ? 20 : followersCount > 50000 ? 10 : 0;
    const candidateScore =
      baseScore +
      Math.round(outlierScore * 2) +
      (commentLikes * 3) +
      followerBonus;

    // 6. Save to Database (creates as pending)
    const candidate = await prisma.creatorCandidate.create({
      data: {
        workspaceId,
        linkedinUrl,
        name: profileName,
        headline: profileHeadline,
        bio,
        avatarUrl: profileAvatar,
        location,
        rawMetadata,
        followersCount,
        avgEngagementRate,
        discoveredFromCreatorId,
        discoveryReason,
        candidateScore,
        status: 'pending',
        commentLikes,
      },
    });

    log.info('New pending creator candidate created successfully', {
      workspaceId,
      linkedinUrl,
      candidateId: candidate.id,
      candidateScore
    });

    return { status: 'created', id: candidate.id, score: candidateScore };
  } catch (error: unknown) {
    log.error('Failed to process creator enrichment job', {
      jobId: job.id,
      linkedinUrl,
      error: sanitizeLogErrorMessage(error instanceof Error ? error.message : String(error))
    });
    throw error;
  }
};

export const creatorEnrichmentWorker = new Worker<CreatorEnrichmentJobData>(
  'creator-enrichment',
  processCreatorEnrichmentJob,
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 1, // Slow processing to respect API rate limits
    limiter: {
      max: 1,
      duration: 10000, // 1 job per 10 seconds
    },
  }
);
