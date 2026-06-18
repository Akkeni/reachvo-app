import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { HookService } from './hook.service';
import { PostModel } from '@/backend/models/post.model';
import { AuditModel } from '@/backend/models/audit.model';
import { callFastAPI } from '@/lib/internal-api/client';
import { WORKSPACE_ID } from '@/lib/constants';

vi.mock('@/backend/models/post.model', () => ({
  PostModel: {
    getTopScoringPosts: vi.fn(),
  },
}));

vi.mock('@/backend/models/audit.model', () => ({
  AuditModel: {
    createAiAuditLog: vi.fn(),
  },
}));

vi.mock('@/backend/models/hook.model', () => ({
  HookModel: {
    createGeneration: vi.fn().mockResolvedValue({ id: 'mock-gen-id' }),
  },
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

describe('HookService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fails if there are fewer than 5 posts', async () => {
    (PostModel.getTopScoringPosts as Mock).mockResolvedValue([
      { id: '1', postText: 'Post 1', outlierScore: 2.0 },
    ]);

    await expect(
      HookService.generateHooks({
        workspaceId: WORKSPACE_ID,
        userId: 'user-1',
        topic: 'AI and coding',
        targetAudience: 'Engineers',
        linkedinUrl: 'https://linkedin.com/in/testuser',
        tone: 'professional',
      })
    ).rejects.toThrow('Not enough creator post data available');

    expect(PostModel.getTopScoringPosts).toHaveBeenCalledWith(WORKSPACE_ID, 100);
  });

  it('successfully queries top posts and calls FastAPI service', async () => {
    const mockPosts = [
      { id: '1', postText: 'Post 1', outlierScore: 2.0 },
      { id: '2', postText: 'Post 2', outlierScore: 3.5 },
      { id: '3', postText: 'Post 3', outlierScore: 4.1 },
      { id: '4', postText: 'Post 4', outlierScore: 1.2 },
      { id: '5', postText: 'Post 5', outlierScore: 5.0 },
    ];

    (PostModel.getTopScoringPosts as Mock).mockResolvedValue(mockPosts);
    (callFastAPI as Mock).mockResolvedValue({
      hooks: [
        { hook: 'Hook 1', engagement_prediction: 0.9 },
        { hook: 'Hook 2', engagement_prediction: 0.8 },
      ],
      provider: 'GEMINI',
      prompt_version: 'hook_generation_v1',
      cluster_lift_scores: [5.0, 4.1],
    });

    const result = await HookService.generateHooks({
      workspaceId: WORKSPACE_ID,
      userId: 'user-1',
      topic: 'AI and coding',
      targetAudience: 'Engineers',
      linkedinUrl: 'https://linkedin.com/in/testuser',
      tone: 'professional',
    });

    expect(result.hooks[0].hook).toBe('Hook 1');
    expect(result.generationId).toBe('mock-gen-id');
    expect(callFastAPI).toHaveBeenCalledWith('/internal/generate/hooks', {
      workspace_id: WORKSPACE_ID,
      topic: 'AI and coding',
      linkedin_url: 'https://linkedin.com/in/testuser',
      target_audience: 'Engineers',
      tone: 'professional',
      framework: 'general',
      posts: mockPosts.map(p => ({
        id: p.id,
        post_text: p.postText,
        outlier_score: p.outlierScore,
      })),
    });

    const { HookModel } = await import('@/backend/models/hook.model');
    expect(HookModel.createGeneration).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      topic: 'AI and coding',
      targetAudience: 'Engineers',
      tone: 'professional',
      framework: 'general',
      generatedHooks: [
        { hook: 'Hook 1', engagement_prediction: 0.9 },
        { hook: 'Hook 2', engagement_prediction: 0.8 },
      ],
    });

    expect(AuditModel.createAiAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        userId: 'user-1',
        feature: 'hook_generator',
        status: 'success',
      })
    );
  });
});
