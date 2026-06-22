import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { WarmupModel } from './warmup.model';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    warmupAccount: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    warmupDailyLog: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    campaignAuditLog: {
      create: vi.fn(),
    },
  },
}));

describe('WarmupModel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAvailablePeer', () => {
    it('properly scopes CRM peers within different workspaces to prevent cross-tenant leaks', async () => {
      // Mock sender information (belongs to workspace 'ws_1')
      (prisma.warmupAccount.findUnique as Mock).mockResolvedValue({
        id: 'sender_1',
        email: 'sender@company.com',
        isInternalSeed: false,
        workspaceId: 'ws_1',
        userId: 'user_1',
      });

      // No logs in the last 12 hours
      (prisma.warmupDailyLog.findMany as Mock).mockResolvedValue([]);

      // Count for active CRM peers in other workspaces
      (prisma.warmupAccount.count as Mock).mockImplementation((params: any) => {
        // Confirm RLS tenant scope exclusions are present in query parameters
        if (params.where?.workspaceId?.not === 'ws_1') {
          return Promise.resolve(1000);
        }
        return Promise.resolve(0);
      });

      // Pick the peer account
      (prisma.warmupAccount.findFirst as Mock).mockResolvedValue({
        id: 'peer_1',
        email: 'peer@othercompany.com',
      });

      // Override Math.random to avoid seed checks
      const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.95);

      const peer = await WarmupModel.getAvailablePeer('sender_1');

      expect(peer).toEqual({ id: 'peer_1', email: 'peer@othercompany.com' });
      
      // Ensure the audit logger recorded the cross-workspace match event
      expect(prisma.campaignAuditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          workspaceId: 'ws_1',
          event: 'warmup_cross_workspace_peer_match',
          status: 'success',
        }),
      });

      randomSpy.mockRestore();
    });
  });
});
