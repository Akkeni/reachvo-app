import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { ViralFinderController } from './viral-finder.controller';
import { ViralFinderService } from '@/backend/services/viral-finder.service';

vi.mock('@/backend/services/viral-finder.service', () => ({
  ViralFinderService: {
    analyzeUrl: vi.fn(),
  },
}));

describe('ViralFinderController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for invalid payload (invalid url)', async () => {
    const response = await ViralFinderController.handleAnalyzeRequest(workspaceId, userId, {
      linkedinUrl: 'not-a-url',
    });
    expect(response.status).toBe(400);
  });

  it('performs viral analysis successfully', async () => {
    const mockResult = { success: true, postsAnalyzed: 10 };
    (ViralFinderService.analyzeUrl as Mock).mockResolvedValue(mockResult);

    const response = await ViralFinderController.handleAnalyzeRequest(workspaceId, userId, {
      linkedinUrl: 'https://linkedin.com/in/testuser',
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual(mockResult);
    expect(ViralFinderService.analyzeUrl).toHaveBeenCalledWith(
      workspaceId,
      userId,
      'https://linkedin.com/in/testuser'
    );
  });

  it('returns 500 when analyzeUrl service throws error', async () => {
    (ViralFinderService.analyzeUrl as Mock).mockRejectedValue(new Error('Scraper failed'));

    const response = await ViralFinderController.handleAnalyzeRequest(workspaceId, userId, {
      linkedinUrl: 'https://linkedin.com/in/testuser',
    });

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.error).toBe('Scraper failed');
  });
});
