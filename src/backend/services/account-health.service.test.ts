import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { AccountHealthService } from './account-health.service';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    userEmailAccount: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    userLinkedInAccount: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe('AccountHealthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('adjustHealthScore - email', () => {
    it('increases score on positive reply, clamping at 100', async () => {
      (prisma.userEmailAccount.findUnique as Mock).mockResolvedValue({
        id: 'acc_1',
        healthScore: 99,
        healthStatus: 'healthy',
        reputationDegraded: false,
        workspaceId: 'ws_1',
      });

      await AccountHealthService.recordPositiveSignal('acc_1', 'email', 'REPLY');

      expect(prisma.userEmailAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_1' },
        data: {
          healthScore: 100, // Clamped to 100
          healthStatus: 'healthy',
          reputationDegraded: false,
        },
      });
    });

    it('decreases score on negative signal (hard bounce), degrading reputation and status', async () => {
      (prisma.userEmailAccount.findUnique as Mock).mockResolvedValue({
        id: 'acc_1',
        healthScore: 80,
        healthStatus: 'healthy',
        reputationDegraded: false,
        workspaceId: 'ws_1',
      });

      await AccountHealthService.recordNegativeSignal('acc_1', 'email', 'BOUNCE_HARD');

      expect(prisma.userEmailAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_1' },
        data: {
          healthScore: 74, // 80 - 6 = 74
          healthStatus: 'warning', // 74 <= 80 (WARNING threshold) and degraded
          reputationDegraded: true,
          lastWarningAt: expect.any(Date),
        },
      });
    });

    it('sets status to restricted when score drops below restricted threshold', async () => {
      (prisma.userEmailAccount.findUnique as Mock).mockResolvedValue({
        id: 'acc_1',
        healthScore: 20,
        healthStatus: 'warning',
        reputationDegraded: true,
        workspaceId: 'ws_1',
      });

      await AccountHealthService.recordNegativeSignal('acc_1', 'email', 'BOUNCE_HARD');

      expect(prisma.userEmailAccount.update).toHaveBeenCalledWith({
        where: { id: 'acc_1' },
        data: {
          healthScore: 14, // 20 - 6 = 14
          healthStatus: 'restricted', // 14 <= 15 (RESTRICTED threshold)
          reputationDegraded: true,
          lastWarningAt: expect.any(Date),
        },
      });
    });
  });
});
