import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { callFastAPI } from '@/lib/internal-api/client';

interface ScoringJobData {
  workspaceId: string;
  competitorId: string;
}

export const competitorScoringWorker = new Worker<ScoringJobData>(
  'competitor-scoring',
  async (job: Job<ScoringJobData>) => {
    const { workspaceId, competitorId } = job.data;

    // 1. Cross-tenant guard
    const competitor = await prisma.trackedCompetitor.findFirst({
      where: { id: competitorId, workspaceId },
    });

    if (!competitor) {
      throw new Error(`Competitor ${competitorId} not found in workspace ${workspaceId}`);
    }

    // Fetch unscored competitor posts
    const unscoredPosts = await prisma.competitorPost.findMany({
      where: {
        workspaceId,
        trackedCompetitorId: competitorId,
        outlierScore: 0.0,
      },
      take: 100,
    });

    if (unscoredPosts.length === 0) return { scored: 0 };

    try {
      // Map to metrics payload
      const payload = unscoredPosts.map((p) => ({
        id: p.id,
        likes: p.likes,
        comments: p.comments,
        reposts: p.reposts,
        followers: p.followers,
      }));

      // Call FastAPI for scoring
      const scoredPosts = await callFastAPI<
        Array<{
          id: string;
          engagement_score: number;
          engagement_rate: number;
          outlier_score: number;
        }>
      >('/internal/score/posts', {
        posts: payload,
        creator_avg_rate: competitor.avgEngagementRate || 0.0001,
      });

      // Batch updates
      for (const scored of scoredPosts) {
        await prisma.competitorPost.update({
          where: { id: scored.id, workspaceId },
          data: {
            engagementScore: scored.engagement_score,
            engagementRate: scored.engagement_rate,
            outlierScore: scored.outlier_score,
          },
        });
      }

      return { scored: scoredPosts.length };
    } catch (error: unknown) {
      console.error('Failed to score posts for competitor', competitorId, error);
      throw error;
    }
  },
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 5,
  }
);
