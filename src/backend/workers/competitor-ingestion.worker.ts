import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { callFastAPI } from '@/lib/internal-api/client';
import { competitorScoringQueue } from '@/lib/queue/queues';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

import { LinkedInSeederAccountModel } from '@/backend/models/seeder-rotation';

interface IngestionJobData {
  workspaceId: string;
  competitorId: string;
}

interface UnipilePost {
  platform_post_id: string;
  author_name: string;
  post_text: string;
  post_url: string;
  likes: number;
  comments: number;
  reposts: number;
  followers: number;
  posted_at: string;
}

export const processIngestionJob = async (job: Job<IngestionJobData>) => {
  const { workspaceId, competitorId } = job.data;

  try {
    // 1. Cross-tenant guard
    const competitor = await prisma.trackedCompetitor.findFirst({
      where: { id: competitorId, workspaceId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found in workspace ${workspaceId}`);
    }

    // Get the next rotated seeder account
    const seederAcc = await LinkedInSeederAccountModel.getNextSeederAccount();
    const headers: Record<string, string> = {};
    if (seederAcc) {
      headers['x-unipile-account-id'] = seederAcc.unipileAccountId;
    }

    // 2. Call FastAPI for ingestion
    const result = await callFastAPI<{
      posts: UnipilePost[];
      avgEngagementRate?: number;
      bio?: string;
      location?: string;
      rawMetadata?: unknown;
      headline?: string;
      avatarUrl?: string;
      followersCount?: number;
      linkedinId?: string;
      status?: string;
    }>('/internal/ingest/competitor-posts', {
      workspace_id: workspaceId,
      competitor_id: competitorId,
      linkedin_url: competitor.linkedinUrl,
      since_date: competitor.lastFetchedAt?.toISOString(),
      limit: 20,
    }, headers);

    const isRestricted = result.status === 'restricted';

    // 3. Persist posts & calculate average engagement rate
    let avgEngagementRate = competitor.avgEngagementRate;
    if (isRestricted) {
      avgEngagementRate = 0.0;
      // Clean up any existing posts for this competitor if it is now marked as restricted
      await prisma.competitorPost.deleteMany({
        where: { trackedCompetitorId: competitorId }
      });
    } else if (result.posts && result.posts.length > 0) {
      const followers = result.followersCount || competitor.followersCount || 1;
      let totalRate = 0.0;

      const mappedPosts = result.posts.map((p) => {
        const score = p.likes + (p.comments * 2) + (p.reposts * 3);
        const rate = score / Math.max(followers, 1);
        totalRate += rate;

        return {
          workspaceId,
          trackedCompetitorId: competitorId,
          platformPostId: p.platform_post_id,
          author: p.author_name,
          postText: p.post_text,
          postUrl: p.post_url,
          likes: p.likes,
          comments: p.comments,
          reposts: p.reposts,
          followers: p.followers || followers,
          postedAt: new Date(p.posted_at),
        };
      });

      avgEngagementRate = totalRate / result.posts.length;

      await prisma.competitorPost.createMany({
        data: mappedPosts,
        skipDuplicates: true,
      });
    } else if (result.avgEngagementRate && result.avgEngagementRate > 0) {
      avgEngagementRate = result.avgEngagementRate;
    }

    // 4. Update competitor profile details
    await prisma.trackedCompetitor.update({
      where: { id: competitorId },
      data: {
        lastFetchedAt: new Date(),
        isActive: !isRestricted,
        avgEngagementRate,
        ...(result.bio !== undefined && { bio: result.bio }),
        ...(result.location !== undefined && { location: result.location }),
        ...(result.rawMetadata !== undefined && { rawMetadata: result.rawMetadata as Prisma.InputJsonValue }),
        ...(result.headline !== undefined && { headline: result.headline }),
        ...(result.avatarUrl !== undefined && { avatarUrl: result.avatarUrl }),
        ...(result.followersCount !== undefined && { followersCount: result.followersCount }),
        ...(result.linkedinId !== undefined && { linkedinId: result.linkedinId }),
      },
    });

    // 5. Enqueue scoring job only if not restricted
    if (!isRestricted) {
      await competitorScoringQueue.add('score-posts', { workspaceId, competitorId });
    }

    // 6. Audit Log
    await prisma.ingestionAuditLog.create({
      data: {
        workspaceId,
        jobId: job.id || 'unknown',
        pipelineType: 'competitor_monitor',
        status: 'success',
        postsIngested: result.posts?.length || 0,
      },
    });

    // Rate limit delay (polite interval)
    await new Promise((resolve) =>
      setTimeout(resolve, Math.random() * 3000 + 1000)
    );

    return { ingested: result.posts?.length || 0 };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    await prisma.ingestionAuditLog.create({
      data: {
        workspaceId,
        jobId: job.id || 'unknown',
        pipelineType: 'competitor_monitor',
        status: 'failed',
        errorMessage: sanitizeLogErrorMessage(errorMessage),
      },
    });
    throw error;
  }
};

export const competitorIngestionWorker = new Worker<IngestionJobData>(
  'competitor-ingestion',
  processIngestionJob,
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 1,
    limiter: {
      max: 10,
      duration: 60000,
    },
  }
);
