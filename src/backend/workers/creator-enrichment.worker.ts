import { Worker, Job, QueueOptions } from 'bullmq';
import { getRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { callFastAPI } from '@/lib/internal-api/client';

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
  raw_metadata?: any;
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

  try {
    // 1. Check if already monitored in this workspace
    const existingMonitored = await prisma.monitoredCreator.findFirst({
      where: { workspaceId, linkedinUrl },
    });
    if (existingMonitored) {
      return { status: 'ignored', reason: 'already_monitored' };
    }

    // 2. Check if already exists in candidates
    const existingCandidate = await prisma.creatorCandidate.findFirst({
      where: { workspaceId, linkedinUrl },
    });
    if (existingCandidate) {
      if (existingCandidate.status !== 'pending') {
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
        return { status: 'updated', id: existingCandidate.id };
      }
      return { status: 'ignored', reason: 'existing_pending_with_higher_or_equal_likes' };
    }

    // 3. Call FastAPI to enrich profile data
    const enriched = await callFastAPI<FastAPIEnrichResponse>('/internal/creator/enrich', {
      linkedin_url: linkedinUrl,
    });

    const followersCount = enriched.followers_count || 0;
    const avgEngagementRate = enriched.avg_engagement_rate || 0.0;
    const profileName = enriched.name || name || 'Unknown Creator';
    const profileHeadline = enriched.headline || headline || '';
    const profileAvatar = enriched.avatar_url || avatarUrl || '';

    // 4. Validate thresholds (>5k followers, avg engagement rate >= 0.5%)
    if (followersCount < 5000) {
      return { status: 'filtered_out', reason: `followers_count_too_low_${followersCount}` };
    }
    if (avgEngagementRate < 0.005) {
      return { status: 'filtered_out', reason: `engagement_rate_too_low_${avgEngagementRate}` };
    }

    // 5. Calculate candidate score
    const baseScore = 10;
    const followerBonus = followersCount > 100000 ? 20 : followersCount > 50000 ? 10 : 0;
    const candidateScore =
      baseScore +
      Math.round(outlierScore * 2) +
      (commentLikes * 3) +
      followerBonus;

    const bio = enriched.bio || '';
    const location = enriched.location || '';
    const rawMetadata = enriched.raw_metadata || null;

    // 6. Save to Database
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

    return { status: 'created', id: candidate.id, score: candidateScore };
  } catch (error: unknown) {
    console.error('Failed to process creator enrichment job', error);
    throw error;
  }
};

export const creatorEnrichmentWorker = new Worker<CreatorEnrichmentJobData>(
  'creator-enrichment',
  processCreatorEnrichmentJob,
  {
    connection: getRedisConnection() as unknown as QueueOptions['connection'],
    concurrency: 1, // Slow processing to respect API rate limits
    limiter: {
      max: 1,
      duration: 10000, // 1 job per 10 seconds
    },
  }
);
