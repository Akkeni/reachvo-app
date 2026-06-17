import { Worker, Job, QueueOptions } from 'bullmq';
import { getRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { callFastAPI } from '@/lib/internal-api/client';
import { creatorEnrichmentQueue } from '@/lib/queue/queues';
import { HEADLINE_FILTER_KEYWORDS } from '@/lib/constants';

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
      throw new Error(`Creator ${creatorId} not found in workspace ${workspaceId}`);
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

        // Trigger candidate discovery for high-scoring posts (outlierScore >= 5.0)
        if (scored.outlier_score >= 5.0) {
          try {
            const interactions = await callFastAPI<
              Array<{
                linkedin_url: string;
                author_name: string;
                headline?: string;
                avatar_url?: string;
                likes: number;
                interaction_type: 'comment' | 'repost';
              }>
            >('/internal/posts/interactions', {
              platform_post_id: updatedPost.platformPostId,
            });

            for (const interaction of interactions) {
              const headlineText = (interaction.headline || '').toLowerCase();
              const matchesKeyword = HEADLINE_FILTER_KEYWORDS.some((keyword) =>
                headlineText.includes(keyword)
              );

              const matchesLikes =
                interaction.interaction_type !== 'comment' ||
                interaction.likes >= 1;

              if (matchesKeyword && matchesLikes) {
                await creatorEnrichmentQueue.add('enrich-creator', {
                  workspaceId,
                  linkedinUrl: interaction.linkedin_url,
                  name: interaction.author_name,
                  headline: interaction.headline,
                  avatarUrl: interaction.avatar_url,
                  discoveredFromCreatorId: creatorId,
                  discoveryReason:
                    interaction.interaction_type === 'comment'
                      ? 'frequent_commenter'
                      : 'reposted_viral',
                  commentLikes: interaction.likes,
                  outlierScore: scored.outlier_score,
                });
              }
            }
          } catch (err) {
            console.error(
              `Failed to extract candidates for post ${updatedPost.id}:`,
              err
            );
          }
        }
      }

      return { scored: scoredPosts.length };
    } catch (error: unknown) {
      console.error('Failed to score posts for creator', creatorId, error);
      throw error;
    }
  },
  {
    connection:
      getRedisConnection() as unknown as QueueOptions['connection'],
    concurrency: 5,
  }
);
