import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { HookController } from './hook.controller';
import { HookService } from '@/backend/services/hook.service';
import { HookModel } from '@/backend/models/hook.model';

vi.mock('@/backend/services/hook.service', () => ({
  HookService: {
    generateHooks: vi.fn(),
  },
}));

vi.mock('@/backend/models/hook.model', () => ({
  HookModel: {
    selectHook: vi.fn(),
    logFeedback: vi.fn(),
    getAnalytics: vi.fn(),
    listGenerations: vi.fn(),
  },
}));

describe('HookController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('handleGenerateRequest', () => {
    it('returns 400 if validation fails on short topic', async () => {
      const response = await HookController.handleGenerateRequest(workspaceId, userId, {
        topic: 'ab',
        targetAudience: 'founders',
        linkedinUrl: 'https://linkedin.com/in/testuser',
      });
      expect(response.status).toBe(400);
    });

    it('returns 400 for invalid linkedin url format', async () => {
      const response = await HookController.handleGenerateRequest(workspaceId, userId, {
        topic: 'Scaling startups',
        targetAudience: 'founders',
        linkedinUrl: 'https://google.com',
      });
      expect(response.status).toBe(400);
    });

    it('generates hooks successfully', async () => {
      const mockResult = { id: 'gen_123', hooks: ['Hook 1'] };
      (HookService.generateHooks as Mock).mockResolvedValue(mockResult);

      const response = await HookController.handleGenerateRequest(workspaceId, userId, {
        topic: 'Scaling startups',
        targetAudience: 'founders',
        linkedinUrl: 'https://linkedin.com/in/testuser',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockResult);
      expect(HookService.generateHooks).toHaveBeenCalledWith(expect.objectContaining({
        workspaceId,
        userId,
        topic: 'Scaling startups',
        targetAudience: 'founders',
        linkedinUrl: 'https://linkedin.com/in/testuser',
      }));
    });
  });

  describe('handleSelectHook', () => {
    it('selects a hook successfully', async () => {
      const mockUpdated = { id: 'gen_123', selectedHook: 'Hook 1' };
      (HookModel.selectHook as Mock).mockResolvedValue(mockUpdated);

      const response = await HookController.handleSelectHook(workspaceId, 'gen_123', {
        hookText: 'Hook 1',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockUpdated);
      expect(HookModel.selectHook).toHaveBeenCalledWith(workspaceId, 'gen_123', 'Hook 1');
    });
  });

  describe('handleLogFeedback', () => {
    it('logs feedback successfully', async () => {
      const mockUpdated = { id: 'gen_123', feedback: { 'Hook 1': 'good' } };
      (HookModel.logFeedback as Mock).mockResolvedValue(mockUpdated);

      const response = await HookController.handleLogFeedback(workspaceId, 'gen_123', {
        hookText: 'Hook 1',
        rating: 'good',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockUpdated);
      expect(HookModel.logFeedback).toHaveBeenCalledWith({
        workspaceId,
        generationId: 'gen_123',
        hookText: 'Hook 1',
        rating: 'good',
      });
    });
  });
});
