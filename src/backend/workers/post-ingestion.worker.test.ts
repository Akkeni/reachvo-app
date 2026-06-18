import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { prisma } from '@/lib/prisma';
import { processIngestionJob } from './post-ingestion.worker';
import { Job } from 'bullmq';

// Mock dependencies
vi.mock('@/lib/prisma', () => ({
  prisma: {
    monitoredCreator: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    creatorPost: {
      createMany: vi.fn(),
    },
    ingestionAuditLog: {
      create: vi.fn(),
    }
  }
}));

vi.mock('bullmq', () => ({
  Worker: vi.fn(),
}));

vi.mock('@/lib/queue/redis', () => ({
  getRedisConnection: vi.fn(() => ({})),
  createDedicatedRedisConnection: vi.fn(() => ({})),
}));

vi.mock('@/lib/queue/queues', () => ({
  postScoringQueue: {
    add: vi.fn(),
  }
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

interface IngestionJobData {
  workspaceId: string;
  creatorId: string;
}

describe('Post Ingestion Worker - Tenant Isolation & Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws an error if creator does not belong to workspace (Tenant Isolation)', async () => {
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue(null);

    const jobMock = {
      id: 'job-1',
      data: {
        workspaceId: 'tenant-A',
        creatorId: 'creator-owned-by-tenant-B'
      }
    };

    await expect(processIngestionJob(jobMock as unknown as Job<IngestionJobData>)).rejects.toThrow(
      'Creator creator-owned-by-tenant-B not found in workspace tenant-A'
    );

    expect(prisma.ingestionAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workspaceId: 'tenant-A',
          status: 'failed',
        })
      })
    );
  });
});
