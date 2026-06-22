import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { callFastAPI } from '@/lib/internal-api/client';
import { extractCandidatesFromPost } from '@/backend/workers/lib/candidate-extraction';

import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

interface ScoringJobData {
  workspaceId: string;
  creatorId: string;
}

export const postScoringWorker = new Worker<ScoringJobData>(
  'post-scoring',
  async (job: Job<ScoringJobData>) => {
    const { workspaceId, creatorId } = job.data;

    // 1. Cross-tenant guard
    const creator = await prisma.monitoredCreator.findFirst({
      where: { id: creatorId, workspaceId },
    });

    if (!creator) {
      console.error(
        `[post-scoring] Creator not found or unauthorized. ID: ${creatorId}, Workspace: ${workspaceId}`
      );
      throw new Error('Creator not found or unauthorized for workspace.');
    }

    // Fetch unscored posts
    const unscoredPosts = await prisma.creatorPost.findMany({
      where: {
        workspaceId,
        monitoredCreatorId: creatorId,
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
        creator_avg_rate: creator.avgEngagementRate || 0.0001,
      });

      // Batch updates
      for (const scored of scoredPosts) {
        const updatedPost = await prisma.creatorPost.update({
          where: { id: scored.id, workspaceId },
          data: {
            engagementScore: scored.engagement_score,
            engagementRate: scored.engagement_rate,
            outlierScore: scored.outlier_score,
          },
        });

        // Surface candidates from viral posts via the shared extraction helper.
        // The helper calls the Unipile interactions API and enqueues enrichment
        // jobs for qualifying commenters / reposters.
        if (scored.outlier_score >= 5.0) {
          try {
            await extractCandidatesFromPost({
              workspaceId,
              platformPostId: updatedPost.platformPostId,
              monitoredCreatorId: updatedPost.monitoredCreatorId,
              outlierScore: scored.outlier_score,
            });

            // Mark this post so the background cron does not re-process it
            await prisma.creatorPost.update({
              where: { id: updatedPost.id, workspaceId },
              data: { candidateProcessed: true },
            });
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            console.error(
              '[post-scoring] Failed to extract candidates for post:',
              updatedPost.id,
              sanitizeLogErrorMessage(errMsg)
            );
          }
        }
      }

      return { scored: scoredPosts.length };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('Failed to score posts for creator ID:', creatorId, sanitizeLogErrorMessage(errMsg));
      throw new Error('Failed to score posts for creator');
    }
  },
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 5,
  }
);
