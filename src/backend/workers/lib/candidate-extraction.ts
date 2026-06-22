import { callFastAPI } from '@/lib/internal-api/client';
import { creatorEnrichmentQueue } from '@/lib/queue/queues';
import { HEADLINE_FILTER_KEYWORDS } from '@/lib/constants';
import { getWorkerLogger } from '@/lib/utils/worker-logger';
import { LinkedInSeederAccountModel } from '@/backend/models/seeder-rotation';

const log = getWorkerLogger('candidate-extraction');

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PostInteraction {
  linkedin_url: string;
  author_name: string;
  headline?: string;
  avatar_url?: string;
  likes: number;
  interaction_type: 'comment' | 'repost';
}

export interface CandidateExtractionParams {
  workspaceId: string;
  platformPostId: string;
  monitoredCreatorId: string | null | undefined;
  outlierScore: number;
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/**
 * Fetches reactions & comments for a high-scoring post via the FastAPI
 * Unipile endpoint, filters interactors by headline keywords and engagement
 * thresholds, then enqueues qualifying profiles in the creator-enrichment
 * queue so they can be evaluated as CreatorCandidate records.
 *
 * This function is intentionally stateless — it does NOT mark the post as
 * processed. Callers are responsible for updating `candidateProcessed = true`
 * after a successful call, so the same post is never re-queried.
 *
 * @returns The number of enrichment jobs successfully enqueued.
 */
export async function extractCandidatesFromPost(
  params: CandidateExtractionParams
): Promise<number> {
  const { workspaceId, platformPostId, monitoredCreatorId, outlierScore } = params;

  log.debug('Fetching interactions for post', {
    workspaceId,
    platformPostId,
    monitoredCreatorId,
    outlierScore,
  });

  const seederAcc = await LinkedInSeederAccountModel.getNextSeederAccount();
  const headers: Record<string, string> = {};
  if (seederAcc) {
    headers['x-unipile-account-id'] = seederAcc.unipileAccountId;
  }

  const fetchStart = Date.now();
  const interactions = await callFastAPI<PostInteraction[]>(
    '/internal/posts/interactions',
    { platform_post_id: platformPostId },
    headers
  );
  const fetchMs = Date.now() - fetchStart;

  log.debug('Interactions fetched', {
    workspaceId,
    platformPostId,
    totalInteractions: interactions.length,
    fetchDurationMs: fetchMs,
  });

  if (interactions.length === 0) {
    log.debug('No interactions returned for post', { workspaceId, platformPostId });
  }

  let enqueued = 0;
  let skippedNoKeyword = 0;
  let skippedLowLikes = 0;

  for (const interaction of interactions) {
    const headlineText = (interaction.headline || '').toLowerCase();

    // Only surface profiles whose headline matches at least one target keyword
    const matchesKeyword = HEADLINE_FILTER_KEYWORDS.some((kw) =>
      headlineText.includes(kw)
    );

    // Comments must have received at least 1 like to qualify (avoids noise).
    // Reposts always qualify regardless of likes — reposter intent signals interest.
    const matchesLikes =
      interaction.interaction_type !== 'comment' || interaction.likes >= 1;

    if (!matchesKeyword) {
      skippedNoKeyword++;
      continue;
    }

    if (!matchesLikes) {
      skippedLowLikes++;
      continue;
    }

    await creatorEnrichmentQueue.add('enrich-creator', {
      workspaceId,
      linkedinUrl: interaction.linkedin_url,
      name: interaction.author_name,
      headline: interaction.headline,
      avatarUrl: interaction.avatar_url,
      discoveredFromCreatorId: monitoredCreatorId ?? undefined,
      discoveryReason:
        interaction.interaction_type === 'comment'
          ? 'frequent_commenter'
          : 'reposted_viral',
      commentLikes: interaction.likes,
      outlierScore,
    });

    log.debug('Enrichment job queued', {
      workspaceId,
      platformPostId,
      linkedinUrl: interaction.linkedin_url,
      name: interaction.author_name,
      discoveryReason: interaction.interaction_type === 'comment' ? 'frequent_commenter' : 'reposted_viral',
    });

    enqueued++;
  }

  log.info('Extraction complete', {
    workspaceId,
    platformPostId,
    totalInteractions: interactions.length,
    enqueued,
    skippedNoKeyword,
    skippedLowLikes,
  });

  return enqueued;
}
