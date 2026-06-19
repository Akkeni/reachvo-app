import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CompetitorService } from './competitor.service';
import { CompetitorModel } from '@/backend/models/competitor.model';
import { WorkspaceModel } from '@/backend/models/workspace.model';
import { competitorIngestionQueue } from '@/lib/queue/queues';
import { prisma } from '@/lib/prisma';
import { WORKSPACE_ID } from '@/lib/constants';

vi.mock('@/backend/models/competitor.model', () => ({
  CompetitorModel: {
    upsertCompetitor: vi.fn(),
    getTrackedCompetitor: vi.fn(),
  },
}));

vi.mock('@/backend/models/workspace.model', () => ({
  WorkspaceModel: {
    ensureExists: vi.fn(),
  },
}));

vi.mock('@/lib/queue/queues', () => ({
  competitorIngestionQueue: {
    add: vi.fn(),
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    trackedCompetitor: {
      findMany: vi.fn(),
    },
    competitorPost: {
      findMany: vi.fn(),
    },
  },
}));

describe('CompetitorService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('trackCompetitors', () => {
    it('successfully processes valid competitor URLs and enqueues ingestion', async () => {
      (WorkspaceModel.ensureExists as Mock).mockResolvedValue(undefined);
      (CompetitorModel.upsertCompetitor as Mock).mockResolvedValue({ id: 'comp_1' });

      const competitors = [
        { linkedinUrl: 'https://www.linkedin.com/in/stevejobs', name: 'Steve Jobs' },
        { linkedinUrl: 'invalid-url', name: 'Invalid User' }, // should be skipped
      ];

      const result = await CompetitorService.trackCompetitors({
        workspaceId: WORKSPACE_ID,
        competitors,
      });

      expect(WorkspaceModel.ensureExists).toHaveBeenCalledWith(WORKSPACE_ID);
      expect(CompetitorModel.upsertCompetitor).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        linkedinUrl: 'https://www.linkedin.com/in/stevejobs',
        name: 'Steve Jobs',
      });
      expect(competitorIngestionQueue.add).toHaveBeenCalledWith('ingest-competitor-posts', {
        workspaceId: WORKSPACE_ID,
        competitorId: 'comp_1',
      });

      expect(result).toEqual({
        tracked: 1,
        duplicatesSkipped: 0,
        invalidUrls: 1,
      });
    });
  });

  describe('listCompetitors', () => {
    it('returns a list of tracked competitors', async () => {
      const mockList = [{ id: 'comp_1', name: 'Steve Jobs' }];
      (prisma.trackedCompetitor.findMany as Mock).mockResolvedValue(mockList);

      const result = await CompetitorService.listCompetitors(WORKSPACE_ID);
      expect(result).toEqual(mockList);
      expect(prisma.trackedCompetitor.findMany).toHaveBeenCalledWith({
        where: { workspaceId: WORKSPACE_ID },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('getCompetitorPosts', () => {
    it('returns scored competitor posts', async () => {
      const mockPosts = [{ id: 'post_1', outlierScore: 8.5 }];
      (prisma.competitorPost.findMany as Mock).mockResolvedValue(mockPosts);

      const result = await CompetitorService.getCompetitorPosts(WORKSPACE_ID, 20);
      expect(result).toEqual(mockPosts);
      expect(prisma.competitorPost.findMany).toHaveBeenCalledWith({
        where: { workspaceId: WORKSPACE_ID },
        orderBy: { outlierScore: 'desc' },
        take: 20,
        include: {
          trackedCompetitor: {
            select: {
              name: true,
              avatarUrl: true,
              followersCount: true,
            },
          },
        },
      });
    });
  });
});
