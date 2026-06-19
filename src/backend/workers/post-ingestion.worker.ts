import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { callFastAPI } from '@/lib/internal-api/client';
import { postScoringQueue } from '@/lib/queue/queues';
import {
  _ISO_ALPHA2_CODES,
  GEOCONTEXT_API_BASE_URL,
  GEOCONTEXT_USER_AGENT,
  US_CITIES_AND_STATES,
  UK_CITIES,
  CA_CITIES,
  DE_CITIES,
  FR_CITIES,
  NL_CITIES,
  ES_CITIES,
  IE_CITIES,
  IN_CITIES,
  SG_CITIES,
  JP_CITIES
} from '@/lib/constants';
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
    });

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
/**
 * Extracts an ISO 3166-1 alpha-2 country code from a free-text location string
 * returned by LinkedIn / Unipile (e.g. "San Francisco, CA, US", "London, United Kingdom",
 * "Mumbai, Maharashtra, India", "fr.linkedin.com region").
 *
 * Strategy (in priority order):
 *  1. Non-static external Geocoding API lookup (OSM Nominatim) - high reliability.
 *  2. Bare 2-letter uppercase ISO code that appears as a standalone token.
 *  3. Match display name against the Intl display-name map.
 *  4. Heuristic fallback for common metropolitan areas.
 *  5. Fallback to default locale from rawMetadata only if location is absent or doesn't resolve,
 *     and if the resolved code is US, only allow if location indicates US or is empty.
 *
 * Returns null when no confident match is found — callers should treat null as
 * "country unknown" and never guess.
 */
export async function deriveCountryCode(location: string | null | undefined, rawMetadata?: unknown): Promise<string | null> {
  const loc = location ? location.trim() : '';

  // 1. Try Nominatim Geocoding API first
  if (loc) {
    try {
      const cleanedLoc = loc
        .replace(/Metropolitan Area/gi, '')
        .replace(/Area/gi, '')
        .replace(/Greater/gi, '')
        .trim();

      const response = await fetch(
        `${GEOCONTEXT_API_BASE_URL}?q=${encodeURIComponent(cleanedLoc)}&format=json&addressdetails=1&limit=1`,
        {
          headers: {
            'User-Agent': GEOCONTEXT_USER_AGENT
          }
        }
      );

      if (response.ok) {
        const data = (await response.json()) as Array<{ address?: { country_code?: string } }>;
        if (data && data.length > 0 && data[0].address?.country_code) {
          return data[0].address.country_code.toUpperCase();
        }
      }
    } catch (err) {
      console.warn('[deriveCountryCode] Geocoding API call failed:', err);
    }
  }

  // 2. Try static name mapping / patterns if Nominatim failed
  if (loc) {
    // Bare ISO alpha-2 code token (e.g. the "US" in "Austin, TX, US")
    const bareCodeMatch = loc.match(/(?:^|[\s,/])([A-Z]{2})(?:[\s,/]|$)/);
    if (bareCodeMatch) {
      const candidate = bareCodeMatch[1];
      if (_ISO_ALPHA2_CODES.includes(candidate)) {
        return candidate;
      }
    }

    // Match against Intl display names
    const lowerLoc = loc.toLowerCase();
    let bestCode: string | null = null;
    let bestLen = 0;
    for (const [name, code] of _COUNTRY_NAME_TO_CODE) {
      if (lowerLoc.includes(name) && name.length > bestLen) {
        bestLen = name.length;
        bestCode = code;
      }
    }
    if (bestCode) {
      return bestCode;
    }

    // Heuristic fallbacks for common cities/states
    if (US_CITIES_AND_STATES.some(keyword => lowerLoc.includes(keyword))) {
      return 'US';
    }
    if (UK_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'GB';
    }
    if (CA_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'CA';
    }
    if (DE_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'DE';
    }
    if (FR_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'FR';
    }
    if (NL_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'NL';
    }
    if (ES_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'ES';
    }
    if (IE_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'IE';
    }
    if (IN_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'IN';
    }
    if (SG_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'SG';
    }
    if (JP_CITIES.some(keyword => lowerLoc.includes(keyword))) {
      return 'JP';
    }
  }

  // 3. Fall back to locale only if everything else failed
  if (rawMetadata) {
    const meta = rawMetadata as Record<string, unknown>;
    const specifics = meta.specifics as Record<string, unknown> | undefined;
    const defaultLocale = specifics?.default_locale || meta.default_locale;
    if (typeof defaultLocale === 'string') {
      const parts = defaultLocale.split(/[-_]/);
      const parsedCode = parts[parts.length - 1]?.toUpperCase();
      if (parsedCode && _ISO_ALPHA2_CODES.includes(parsedCode)) {
        if (parsedCode === 'US') {
          // Only allow US if location is empty/missing, or explicitly contains a US indicator
          const lowerLoc = loc.toLowerCase();
          const hasUSIndicator =
            !loc ||
            lowerLoc.includes('usa') ||
            lowerLoc.includes('united states') ||
            /(?:^|[\s,/])(us|usa)(?:[\s,/]|$)/i.test(loc) ||
            US_CITIES_AND_STATES.some(keyword => lowerLoc.includes(keyword));

          if (hasUSIndicator) {
            return 'US';
          }
        } else {
          return parsedCode;
        }
      }
    }
  }

  return null;
}


