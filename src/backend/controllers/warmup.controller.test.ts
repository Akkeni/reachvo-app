import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { WarmupController } from './warmup.controller';
import { WarmupModel } from '../models/warmup.model';
import { DnsWarmupCheckerService } from '../services/dns-warmup-checker.service';

vi.mock('../models/warmup.model', () => ({
  WarmupModel: {
    getConnectedEmailAccountsByUserId: vi.fn(),
    getWarmupAccountsByIds: vi.fn(),
    getWarmupDailyStats: vi.fn(),
    getWarmupLifetimeStats: vi.fn(),
    getWarmupActiveThreadsCount: vi.fn(),
    getWarmupAccountByEmailAccountId: vi.fn(),
    getWarmupAccountWithCredentials: vi.fn(),
    getWarmupAccountHistoricalStats: vi.fn(),
    getWarmupLifetimeLogStats: vi.fn(),
    getWarmupAccountReceivedLifetimeStats: vi.fn(),
    getRecentWarmupActivities: vi.fn(),
    getRecentWarmupThreadsForAccount: vi.fn(),
    getWarmupProviderBreakdown: vi.fn(),
    updateWarmupAccount: vi.fn(),
    updateUserEmailAccountAutoWarmup: vi.fn(),
    getAdminWarmupSeeders: vi.fn(),
    getEligibleEmailsForSeeders: vi.fn(),
    toggleAdminWarmupSeeder: vi.fn(),
    deleteAdminWarmupSeeder: vi.fn(),
  },
}));

vi.mock('../services/dns-warmup-checker.service', () => ({
  DnsWarmupCheckerService: {
    getAuthScore: vi.fn(),
  },
}));

describe('WarmupController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getOverview', () => {
    it('returns overview stats successfully', async () => {
      (WarmupModel.getConnectedEmailAccountsByUserId as Mock).mockResolvedValue([{ id: 'email_acc_1' }]);
      (WarmupModel.getWarmupAccountsByIds as Mock).mockResolvedValue([{ id: 'warmup_acc_1' }]);
      (WarmupModel.getWarmupDailyStats as Mock).mockResolvedValue({ sent: 5, received: 4 });
      (WarmupModel.getWarmupLifetimeStats as Mock).mockResolvedValue({ sent: 100, received: 90 });
      (WarmupModel.getWarmupActiveThreadsCount as Mock).mockResolvedValue(12);

      const response = await WarmupController.getOverview(workspaceId, userId);
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({
        daily: { sent: 5, received: 4 },
        lifetime: { sent: 100, received: 90 },
        activeThreadsCount: 12,
      });
      expect(WarmupModel.getWarmupDailyStats).toHaveBeenCalledWith(['warmup_acc_1']);
    });
  });

  describe('toggleWarmup', () => {
    it('returns 400 for invalid payload parameters', async () => {
      const response = await WarmupController.toggleWarmup(workspaceId, userId, 'warmup_acc_1', {
        warmupEnabled: 'invalid_boolean',
      });
      expect(response.status).toBe(400);
    });

    it('toggles warmup status successfully', async () => {
      (WarmupModel.getWarmupAccountWithCredentials as Mock).mockResolvedValue({
        id: 'warmup_acc_1',
        workspaceId,
        userEmailAccountId: 'email_acc_1',
      });

      const response = await WarmupController.toggleWarmup(workspaceId, userId, 'warmup_acc_1', {
        warmupEnabled: true,
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({ success: true, warmupEnabled: true });
      expect(WarmupModel.updateWarmupAccount).toHaveBeenCalledWith(workspaceId, userId, 'warmup_acc_1', {
        warmupEnabled: true,
      });
      expect(WarmupModel.updateUserEmailAccountAutoWarmup).toHaveBeenCalledWith(workspaceId, userId, 'email_acc_1', true);
    });
  });
});
