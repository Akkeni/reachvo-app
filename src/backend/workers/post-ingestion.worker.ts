import { Worker, Job } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { callFastAPI } from '@/lib/internal-api/client';
import { postScoringQueue } from '@/lib/queue/queues';
import { _ISO_ALPHA2_CODES } from '@/lib/constants';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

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

  try {
    // 1. Cross-tenant guard
    const creator = await prisma.monitoredCreator.findFirst({
      where: { id: creatorId, workspaceId },
    });

    if (!creator) {
      throw new Error(`Creator ${creatorId} not found in workspace ${workspaceId}`);
    }

    // 2. Call FastAPI for ingestion
    const result = await callFastAPI<{
      posts: UnipilePost[];
      avgEngagementRate?: number;
      bio?: string;
      location?: string;
      rawMetadata?: any;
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
    });

    const isRestricted = result.status === 'restricted';

    // 3. Persist posts & calculate average engagement rate
    let avgEngagementRate = 0.0;
    if (isRestricted) {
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
    }

    // 4. Update creator
    await prisma.monitoredCreator.update({
      where: { id: creatorId },
      data: {
        lastFetchedAt: new Date(),
        isActive: !isRestricted,
        avgEngagementRate: isRestricted ? 0.0 : (avgEngagementRate || result.avgEngagementRate || 0.0),
        ...(result.bio !== undefined && { bio: result.bio }),
        ...(result.location !== undefined && { 
          location: result.location,
          countryCode: isRestricted ? null : deriveCountryCode(result.location),
        }),
        ...(result.rawMetadata !== undefined && { rawMetadata: result.rawMetadata }),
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
    connection: createDedicatedRedisConnection() as any,
    concurrency: 1,
    limiter: {
      max: 10,
      duration: 60000,
    },
  }
);



/**
 * Reverse-lookup map: lowercase English country display name → ISO alpha-2 code.
 * Built once at module load using the V8/Node Intl runtime — no npm packages needed.
 * Covers all ~250 UN-recognised countries.
 */
const _COUNTRY_NAME_TO_CODE = ((): Map<string, string> => {
  const map = new Map<string, string>();
  try {
    const fmt = new Intl.DisplayNames(['en'], { type: 'region' });
    for (const code of _ISO_ALPHA2_CODES) {
      const name = fmt.of(code);
      if (name) {
        map.set(name.toLowerCase(), code);
      }
    }
  } catch {
    // Intl.DisplayNames unavailable in this runtime — map will be empty and
    // deriveCountryCode will return null, which is a safe degradation.
  }
  return map;
})();

/**
 * Extracts an ISO 3166-1 alpha-2 country code from a free-text location string
 * returned by LinkedIn / Unipile (e.g. "San Francisco, CA, US", "London, United Kingdom",
 * "Mumbai, Maharashtra, India", "fr.linkedin.com region").
 *
 * Strategy (in priority order):
 *  1. Match a bare 2-letter uppercase ISO code that appears as a standalone token
 *     (handles "London, GB" or "San Jose, CA, US").
 *  2. Match the longest substring of the location against the Intl display-name map
 *     (handles "United States", "United Kingdom", "United Arab Emirates", etc.).
 *
 * Returns null when no confident match is found — callers should treat null as
 * "country unknown" and never guess.
 */
function deriveCountryCode(location: string | null | undefined): string | null {
  if (!location) return null;
  const trimmed = location.trim();

  // Pass 1 — look for a bare ISO alpha-2 code token (e.g. the "US" in "Austin, TX, US")
  // We require it to be a word boundary so "US" in "BUSINESS" does not match.
  const bareCodeMatch = trimmed.match(/(?:^|[\s,/])([A-Z]{2})(?:[\s,/]|$)/);
  if (bareCodeMatch) {
    const candidate = bareCodeMatch[1];
    // Confirm it is actually a known ISO code to avoid false positives like "TX"
    if (_ISO_ALPHA2_CODES.includes(candidate)) {
      return candidate;
    }
  }

  // Pass 2 — match against Intl display names (longest match wins to prefer
  // "United Arab Emirates" over a shorter "United" spurious hit)
  const loc = trimmed.toLowerCase();
  let bestCode: string | null = null;
  let bestLen = 0;
  for (const [name, code] of _COUNTRY_NAME_TO_CODE) {
    if (loc.includes(name) && name.length > bestLen) {
      bestLen = name.length;
      bestCode = code;
    }
  }

  return bestCode;
}


