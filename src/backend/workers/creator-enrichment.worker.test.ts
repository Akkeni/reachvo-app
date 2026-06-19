import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { prisma } from '@/lib/prisma';
import { processCreatorEnrichmentJob } from './creator-enrichment.worker';
import { Job } from 'bullmq';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    monitoredCreator: {
      findFirst: vi.fn(),
    },
    creatorCandidate: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock('bullmq', () => ({
  Worker: vi.fn(),
}));

vi.mock('@/lib/queue/redis', () => ({
  getRedisConnection: vi.fn(() => ({})),
  createDedicatedRedisConnection: vi.fn(() => ({})),
}));

vi.mock('@/lib/queue/queues', () => ({
  creatorEnrichmentQueue: {
    add: vi.fn(),
  },
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

// Import mock reference to mock callFastAPI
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

describe('Creator Enrichment Worker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('skips if already monitored in workspace', async () => {
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue({ id: 'creator-1' });

    const jobMock = {
      id: 'job-1',
      data: {
        workspaceId: 'tenant-A',
        linkedinUrl: 'https://linkedin.com/in/already-monitored',
        discoveryReason: 'frequent_commenter',
        commentLikes: 5,
        outlierScore: 6.0,
      },
    };

    const result = await processCreatorEnrichmentJob(jobMock as unknown as Job<CreatorEnrichmentJobData>);
    expect(result).toEqual({ status: 'ignored', reason: 'already_monitored' });
    expect(callFastAPI).not.toHaveBeenCalled();
  });

  it('filters out if followers count < 5000', async () => {
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue(null);
    (prisma.creatorCandidate.findFirst as Mock).mockResolvedValue(null);
    (callFastAPI as Mock).mockResolvedValue({
      followers_count: 4500,
      avg_engagement_rate: 0.02,
      name: 'Alice Underlimit',
    });
    (prisma.creatorCandidate.create as Mock).mockResolvedValue({
      id: 'rejected-1',
    });

    const jobMock = {
      id: 'job-2',
      data: {
        workspaceId: 'tenant-A',
        linkedinUrl: 'https://linkedin.com/in/underlimit',
        discoveryReason: 'frequent_commenter',
        commentLikes: 5,
        outlierScore: 6.0,
      },
    };

    const result = await processCreatorEnrichmentJob(jobMock as unknown as Job<CreatorEnrichmentJobData>);
    expect(result).toEqual({
      status: 'filtered_out',
      id: 'rejected-1',
      reason: 'followers_count_too_low_4500',
    });
    expect(prisma.creatorCandidate.create).toHaveBeenCalled();
  });

  it('creates candidate on satisfying followers and engagement criteria', async () => {
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue(null);
    (prisma.creatorCandidate.findFirst as Mock).mockResolvedValue(null);
    (callFastAPI as Mock).mockResolvedValue({
      followers_count: 12000,
      avg_engagement_rate: 0.015,
      name: 'Bob Candidate',
      headline: 'Founder @ BobTech',
      avatar_url: 'avatar-url',
    });
    (prisma.creatorCandidate.create as Mock).mockResolvedValue({
      id: 'candidate-123',
      candidateScore: 47,
    });

    const jobMock = {
      id: 'job-3',
      data: {
        workspaceId: 'tenant-A',
        linkedinUrl: 'https://linkedin.com/in/bob',
        discoveryReason: 'frequent_commenter',
        commentLikes: 5, // 5 * 3 = 15
        outlierScore: 6.0, // 6 * 2 = 12
        // Base = 10, Follower > 5k = 0, Total = 10 + 12 + 15 = 37
      },
    };

    await processCreatorEnrichmentJob(jobMock as unknown as Job<CreatorEnrichmentJobData>);
    expect(prisma.creatorCandidate.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: 'Bob Candidate',
        followersCount: 12000,
        avgEngagementRate: 0.015,
        candidateScore: 37, // Verified calculated score
      }),
    });
  });
});
