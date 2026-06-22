import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { extractCandidatesFromPost } from './candidate-extraction';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

vi.mock('@/lib/queue/queues', () => ({
  creatorEnrichmentQueue: { add: vi.fn() },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {},
}));


import { callFastAPI } from '@/lib/internal-api/client';
import { creatorEnrichmentQueue } from '@/lib/queue/queues';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('extractCandidatesFromPost', () => {
  const BASE_PARAMS = {
    workspaceId: 'ws-test-123',
    platformPostId: 'post-abc',
    monitoredCreatorId: 'creator-xyz',
    outlierScore: 7.5,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('enqueues enrichment job for a qualifying commenter with a matching keyword and ≥1 like', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/john-doe',
        author_name: 'John Doe',
        headline: 'CEO at SaaS Ventures',
        avatar_url: 'https://example.com/avatar.jpg',
        likes: 2,
        interaction_type: 'comment',
      },
    ]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    expect(count).toBe(1);
    expect(creatorEnrichmentQueue.add).toHaveBeenCalledOnce();
    expect(creatorEnrichmentQueue.add).toHaveBeenCalledWith(
      'enrich-creator',
      expect.objectContaining({
        workspaceId: BASE_PARAMS.workspaceId,
        linkedinUrl: 'https://linkedin.com/in/john-doe',
        discoveryReason: 'frequent_commenter',
        outlierScore: BASE_PARAMS.outlierScore,
        discoveredFromCreatorId: BASE_PARAMS.monitoredCreatorId,
      })
    );
  });

  it('does NOT enqueue a commenter whose headline has no matching keyword', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/jane-smith',
        author_name: 'Jane Smith',
        headline: 'Student at Harvard University',
        avatar_url: null,
        likes: 5,
        interaction_type: 'comment',
      },
    ]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    expect(count).toBe(0);
    expect(creatorEnrichmentQueue.add).not.toHaveBeenCalled();
  });

  it('does NOT enqueue a commenter with 0 likes (noise filter)', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/low-likes',
        author_name: 'Low Engagement',
        headline: 'Founder at Startup Co',
        avatar_url: null,
        likes: 0,
        interaction_type: 'comment',
      },
    ]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    expect(count).toBe(0);
    expect(creatorEnrichmentQueue.add).not.toHaveBeenCalled();
  });

  it('enqueues a reposter even with 0 likes (reposts always qualify)', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/reposter',
        author_name: 'Repost Person',
        headline: 'Growth hacker and builder',
        avatar_url: null,
        likes: 0,
        interaction_type: 'repost',
      },
    ]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    expect(count).toBe(1);
    expect(creatorEnrichmentQueue.add).toHaveBeenCalledWith(
      'enrich-creator',
      expect.objectContaining({ discoveryReason: 'reposted_viral' })
    );
  });

  it('handles an empty interactions list gracefully', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    expect(count).toBe(0);
    expect(creatorEnrichmentQueue.add).not.toHaveBeenCalled();
  });

  it('propagates FastAPI errors to the caller (non-swallowed)', async () => {
    vi.mocked(callFastAPI).mockRejectedValueOnce(new Error('Unipile timeout'));

    await expect(extractCandidatesFromPost(BASE_PARAMS)).rejects.toThrow('Unipile timeout');
    expect(creatorEnrichmentQueue.add).not.toHaveBeenCalled();
  });

  it('passes undefined discoveredFromCreatorId when monitoredCreatorId is null', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/no-parent',
        author_name: 'No Parent Creator',
        headline: 'AI researcher and builder',
        avatar_url: null,
        likes: 3,
        interaction_type: 'comment',
      },
    ]);

    await extractCandidatesFromPost({ ...BASE_PARAMS, monitoredCreatorId: null });

    expect(creatorEnrichmentQueue.add).toHaveBeenCalledWith(
      'enrich-creator',
      expect.objectContaining({ discoveredFromCreatorId: undefined })
    );
  });

  it('returns correct count when multiple interactions qualify', async () => {
    vi.mocked(callFastAPI).mockResolvedValueOnce([
      {
        linkedin_url: 'https://linkedin.com/in/a',
        author_name: 'A',
        headline: 'Founder',
        likes: 1,
        interaction_type: 'comment',
      },
      {
        linkedin_url: 'https://linkedin.com/in/b',
        author_name: 'B',
        headline: 'No match headline',
        likes: 5,
        interaction_type: 'comment',
      },
      {
        linkedin_url: 'https://linkedin.com/in/c',
        author_name: 'C',
        headline: 'Growth marketer',
        likes: 0,
        interaction_type: 'repost', // reposts always qualify
      },
    ]);

    const count = await extractCandidatesFromPost(BASE_PARAMS);

    // 'a' qualifies (keyword + likes), 'b' does not (no keyword), 'c' qualifies (repost)
    expect(count).toBe(2);
    expect(creatorEnrichmentQueue.add).toHaveBeenCalledTimes(2);
  });
});
