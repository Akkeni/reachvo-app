import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { ViralFinderService } from './viral-finder.service';
import { ViralFinderModel } from '@/backend/models/viral-finder.model';
import { AuditModel } from '@/backend/models/audit.model';
import { callFastAPI } from '@/lib/internal-api/client';
import { prisma } from '@/lib/prisma';
import { WORKSPACE_ID } from '@/lib/constants';

vi.mock('@/backend/models/viral-finder.model', () => ({
  ViralFinderModel: {
    getCachedResult: vi.fn(),
    upsertCachedResult: vi.fn(),
  },
}));

vi.mock('@/backend/models/audit.model', () => ({
  AuditModel: {
    createIngestionAuditLog: vi.fn(),
    createAiAuditLog: vi.fn(),
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    monitoredCreator: {
      findFirst: vi.fn(),
    },
  },
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

describe('ViralFinderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns cached result immediately if present', async () => {
    const mockCache = {
      resultPayload: { posts: [{ id: 'cached_post' }] },
    };
    (ViralFinderModel.getCachedResult as Mock).mockResolvedValue(mockCache);

    const result = await ViralFinderService.analyzeUrl(WORKSPACE_ID, 'user-1', 'https://linkedin.com/in/test');
    expect(result).toEqual(mockCache.resultPayload);
    expect(callFastAPI).not.toHaveBeenCalled();
  });

  it('calls FastAPI and logs success audits when cache is empty', async () => {
    (ViralFinderModel.getCachedResult as Mock).mockResolvedValue(null);
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue({
      avgEngagementRate: 0.08,
    });
    
    const mockApiResponse = {
      posts: [{ platform_post_id: 'post_1' }],
      creator_avg_rate: 0.08,
      llm_meta: {
        provider: 'GEMINI',
        latency_ms: 500,
        prompt_version: 'viral_analysis_v1',
        status: 'success',
      },
    };
    (callFastAPI as Mock).mockResolvedValue(mockApiResponse);

    const result = await ViralFinderService.analyzeUrl(WORKSPACE_ID, 'user-1', 'https://linkedin.com/in/test');

    expect(result).toEqual(mockApiResponse);
    expect(prisma.monitoredCreator.findFirst).toHaveBeenCalled();
    expect(callFastAPI).toHaveBeenCalledWith('/internal/analyze/viral-finder', {
      workspace_id: WORKSPACE_ID,
      linkedin_url: 'https://linkedin.com/in/test',
      limit: 50,
      creator_avg_rate: 0.08,
    }, {
      'x-unipile-account-id': 'mock-seeder-account-id',
    });

    expect(ViralFinderModel.upsertCachedResult).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        linkedinUrl: 'https://linkedin.com/in/test',
        resultPayload: mockApiResponse,
      })
    );

    expect(AuditModel.createIngestionAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        status: 'success',
        postsIngested: 1,
      })
    );

    expect(AuditModel.createAiAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        userId: 'user-1',
        feature: 'viral_finder',
        provider: 'GEMINI',
        status: 'success',
      })
    );
  });

  it('logs failure audit when callFastAPI fails', async () => {
    (ViralFinderModel.getCachedResult as Mock).mockResolvedValue(null);
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue(null);
    (callFastAPI as Mock).mockRejectedValue(new Error('FastAPI error'));

    await expect(
      ViralFinderService.analyzeUrl(WORKSPACE_ID, 'user-1', 'https://linkedin.com/in/test')
    ).rejects.toThrow('FastAPI error');

    expect(AuditModel.createIngestionAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        status: 'failed',
        errorMessage: 'FastAPI error',
      })
    );

    expect(AuditModel.createAiAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        userId: 'user-1',
        status: 'failed',
        errorMessage: 'FastAPI error',
      })
    );
  });
});
