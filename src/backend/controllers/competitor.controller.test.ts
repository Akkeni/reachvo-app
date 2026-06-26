import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CompetitorController } from './competitor.controller';
import { CompetitorService } from '@/backend/services/competitor.service';

vi.mock('@/backend/services/competitor.service', () => ({
  CompetitorService: {
    listCompetitors: vi.fn(),
    getCompetitorPosts: vi.fn(),
    trackCompetitors: vi.fn(),
  },
}));

describe('CompetitorController', () => {
  const workspaceId = 'ws_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('handleListRequest', () => {
    it('returns list of competitors successfully', async () => {
      const mockCompetitors = [{ id: 'comp_1', name: 'Competitor A' }];
      (CompetitorService.listCompetitors as Mock).mockResolvedValue(mockCompetitors);

      const response = await CompetitorController.handleListRequest(
        workspaceId,
        'https://test.com/api/competitors'
      );
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockCompetitors);
      expect(CompetitorService.listCompetitors).toHaveBeenCalledWith(workspaceId);
    });

    it('returns competitor posts when posts=true is passed', async () => {
      const mockPosts = [{ id: 'post_1', text: 'Hello competitors' }];
      (CompetitorService.getCompetitorPosts as Mock).mockResolvedValue(mockPosts);

      const response = await CompetitorController.handleListRequest(
        workspaceId,
        'https://test.com/api/competitors?posts=true&limit=10'
      );
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockPosts);
      expect(CompetitorService.getCompetitorPosts).toHaveBeenCalledWith(workspaceId, 10);
    });

    it('returns 400 if limit parameter is invalid', async () => {
      const response = await CompetitorController.handleListRequest(
        workspaceId,
        'https://test.com/api/competitors?limit=-5'
      );
      expect(response.status).toBe(400);
    });
  });

  describe('handleTrackRequest', () => {
    it('returns 400 for invalid payload (empty competitors array)', async () => {
      const response = await CompetitorController.handleTrackRequest(workspaceId, {
        competitors: [],
      });
      expect(response.status).toBe(400);
    });

    it('successfully registers competitors to track', async () => {
      const mockResult = { success: true, count: 1 };
      (CompetitorService.trackCompetitors as Mock).mockResolvedValue(mockResult);

      const response = await CompetitorController.handleTrackRequest(workspaceId, {
        competitors: [{ name: 'Competitor A', linkedinUrl: 'https://linkedin.com/in/compa' }],
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockResult);
      expect(CompetitorService.trackCompetitors).toHaveBeenCalledWith({
        workspaceId,
        competitors: [{ name: 'Competitor A', linkedinUrl: 'https://linkedin.com/in/compa' }],
      });
    });
  });
});
