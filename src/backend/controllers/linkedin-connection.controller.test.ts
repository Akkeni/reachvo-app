import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { LinkedInConnectionController } from './linkedin-connection.controller';
import { ConnectionModel } from '@/backend/models/connection.model';

vi.mock('@/backend/models/connection.model', () => ({
  ConnectionModel: {
    getLinkedInAccounts: vi.fn(),
    updateLinkedInSettings: vi.fn(),
  },
}));

describe('LinkedInConnectionController', () => {
  const mockContext = {
    workspaceId: 'ws_test_123',
    userId: 'usr_test_123',
    role: 'member' as const,
    params: {},
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists LinkedIn accounts successfully', async () => {
    const mockAccounts = [{ id: '1', fullName: 'John Doe' }];
    (ConnectionModel.getLinkedInAccounts as Mock).mockResolvedValue(mockAccounts);

    const req = new Request('https://test.com/api/connections/linkedin');
    const response = await LinkedInConnectionController.handleGetLinkedInAccounts(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true, data: mockAccounts });
    expect(ConnectionModel.getLinkedInAccounts).toHaveBeenCalledWith('ws_test_123', 'usr_test_123');
  });

  it('gets LinkedIn status connected successfully', async () => {
    const mockAccounts = [{ id: '1', fullName: 'John Doe', status: 'connected' }];
    (ConnectionModel.getLinkedInAccounts as Mock).mockResolvedValue(mockAccounts);

    const req = new Request('https://test.com/api/connections/linkedin?status=true');
    const response = await LinkedInConnectionController.handleGetLinkedInStatus(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ connected: true, account: mockAccounts[0] });
  });

  it('gets LinkedIn status disconnected when no account is configured', async () => {
    (ConnectionModel.getLinkedInAccounts as Mock).mockResolvedValue([]);

    const req = new Request('https://test.com/api/connections/linkedin?status=true');
    const response = await LinkedInConnectionController.handleGetLinkedInStatus(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ connected: false });
  });

  it('updates LinkedIn safety limits and settings', async () => {
    const req = new Request('https://test.com/api/connections/linkedin?id=acc_1', {
      method: 'PATCH',
      body: JSON.stringify({
        accountType: 'premium',
        isWarmup: true,
      }),
    });

    const response = await LinkedInConnectionController.handleUpdateLinkedInSettings(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true, message: 'LinkedIn settings updated successfully.' });
    expect(ConnectionModel.updateLinkedInSettings).toHaveBeenCalledWith(
      'acc_1',
      'ws_test_123',
      'usr_test_123',
      expect.objectContaining({
        accountType: 'premium',
        maxVisitsPer24h: 80,
        isWarmup: true,
        warmupStartedAt: expect.any(Date),
      })
    );
  });
});
