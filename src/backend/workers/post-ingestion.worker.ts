import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { callFastAPI } from '@/lib/internal-api/client';
import { postScoringQueue } from '@/lib/queue/queues';
import { deriveCountryCode } from './lib/country-derivation';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

import { LinkedInSeederAccountModel } from '@/backend/models/seeder-rotation';

interface IngestionJobData {
  workspaceId: string;
  creatorId: string;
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
  const { workspaceId, creatorId } = job.data;
  const maxRetries = 3;

  try {
    // 1. Cross-tenant guard
    const creator = await prisma.monitoredCreator.findFirst({
      where: { id: creatorId, workspaceId },
    });

    if (!creator) {
      throw new Error(`Creator ${creatorId} not found in workspace ${workspaceId}`);
    }

    // Get the next rotated seeder account
    const seederAcc = await LinkedInSeederAccountModel.getNextSeederAccount();
    const headers: Record<string, string> = {};
    if (seederAcc) {
      headers['x-unipile-account-id'] = seederAcc.unipileAccountId;
    }

    // 2. Call FastAPI for ingestion with retry logic
    let result: {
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
    } | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        result = await callFastAPI<{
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
        }>('/internal/ingest/creator-posts', {
          workspace_id: workspaceId,
          creator_id: creatorId,
          linkedin_url: creator.linkedinUrl,
          since_date: creator.lastFetchedAt?.toISOString(),
          limit: 20,
        }, headers);
        break; // Success, exit retry loop
      } catch (error) {
        const lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt < maxRetries - 1) {
          const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 1s, 2s, 4s
          console.warn(`Ingestion attempt ${attempt + 1} failed, retrying in ${delay}ms:`, lastError.message);
          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          throw lastError;
        }
      }
    }

    if (!result) {
      throw new Error('Failed to get ingestion result after all retries');
    }

    const isRestricted = result.status === 'restricted';

    // 3. Persist posts & calculate average engagement rate
    let avgEngagementRate = creator.avgEngagementRate;
    if (isRestricted) {
      avgEngagementRate = 0.0;
      // Clean up any existing posts for this creator if it is now marked as restricted
      await prisma.creatorPost.deleteMany({
        where: { monitoredCreatorId: creatorId }
      });
    } else if (result.posts && result.posts.length > 0) {
      const followers = result.followersCount || creator.followersCount || 1;
      let totalRate = 0.0;

      const mappedPosts = result.posts.map((p) => {
        const score = p.likes + (p.comments * 2) + (p.reposts * 3);
        const rate = score / Math.max(followers, 1);
        totalRate += rate;

        return {
          workspaceId,
          monitoredCreatorId: creatorId,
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

      await prisma.creatorPost.createMany({
        data: mappedPosts,
        skipDuplicates: true,
      });
    } else if (result.avgEngagementRate && result.avgEngagementRate > 0) {
      avgEngagementRate = result.avgEngagementRate;
    }

    // 4. Update creator and refine category/country dynamically
    let derivedCountry: string | null = creator.countryCode;
    if (!isRestricted && (result.location || result.rawMetadata)) {
      if (!derivedCountry || (result.location && result.location !== creator.location)) {
        derivedCountry = await deriveCountryCode(result.location ?? creator.location, result.rawMetadata);
      }
    }

    let category = creator.category;
    if (category === 'general' || category === 'Other') {
      const rawDesc = result.headline || result.bio || (result.rawMetadata as Record<string, unknown>)?.description;
      const desc = (typeof rawDesc === 'string' ? rawDesc : '').toLowerCase();
      if (desc.includes('investor') || desc.includes('venture capitalist') || desc.includes('vc') || desc.includes('funding') || desc.includes('partner at')) {
        category = 'Investor';
      } else if (desc.includes('founder') || desc.includes('ceo') || desc.includes('co-founder') || desc.includes('creator')) {
        category = 'Founder';
      } else if (desc.includes('marketer') || desc.includes('marketing') || desc.includes('growth')) {
        category = 'Marketer';
      } else if (desc.includes('writer') || desc.includes('ghostwriter') || desc.includes('copywriter')) {
        category = 'Writer';
      } else if (desc.includes('sales') || desc.includes('gtm') || desc.includes('sales leader')) {
        category = 'GTM Leader';
      }
    }

    await prisma.monitoredCreator.update({
      where: { id: creatorId },
      data: {
        lastFetchedAt: new Date(),
        isActive: !isRestricted,
        avgEngagementRate,
        category,
        ...(result.bio !== undefined && { bio: result.bio }),
        ...(result.location !== undefined && { 
          location: result.location,
          countryCode: derivedCountry,
        }),
        ...(result.rawMetadata !== undefined && { rawMetadata: result.rawMetadata as Prisma.InputJsonValue }),
        ...(result.headline !== undefined && { headline: result.headline }),
        ...(result.avatarUrl !== undefined && { avatarUrl: result.avatarUrl }),
        ...(result.followersCount !== undefined && { followersCount: result.followersCount }),
        ...(result.linkedinId !== undefined && { linkedinId: result.linkedinId }),
      },
    });

    // 5. Enqueue scoring job only if not restricted
    if (!isRestricted) {
      await postScoringQueue.add('score-posts', { workspaceId, creatorId });
    }

    // 6. Audit Log
    await prisma.ingestionAuditLog.create({
      data: {
        workspaceId,
        monitoredCreatorId: creatorId,
        jobId: job.id || 'unknown',
        pipelineType: 'seed_monitor',
        status: 'success',
        postsIngested: result.posts?.length || 0,
      },
    });

    // 7. Rate limit compliance (fake delay)
    await new Promise((resolve) =>
      setTimeout(resolve, Math.random() * 6000 + 2000)
    );

    return { ingested: result.posts?.length || 0 };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    await prisma.ingestionAuditLog.create({
      data: {
        workspaceId,
        monitoredCreatorId: creatorId,
        jobId: job.id || 'unknown',
        pipelineType: 'seed_monitor',
        status: 'failed',
        errorMessage: sanitizeLogErrorMessage(errorMessage),
      },
    });
    throw error;
  }
};

export const postIngestionWorker = new Worker<IngestionJobData>(
  'post-ingestion',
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






