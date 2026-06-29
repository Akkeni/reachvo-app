import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { EmailConnectionController } from './email-connection.controller';
import { ConnectionModel } from '@/backend/models/connection.model';
import nodemailer from 'nodemailer';

vi.mock('@/backend/models/connection.model', () => ({
  ConnectionModel: {
    getEmailAccounts: vi.fn(),
    updateEmailSettings: vi.fn(),
  },
}));

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn().mockReturnValue({
      verify: vi.fn().mockResolvedValue(true),
    }),
  },
}));

describe('EmailConnectionController', () => {
  const mockContext = {
    workspaceId: 'ws_test_123',
    userId: 'usr_test_123',
    role: 'member' as const,
    params: {},
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists Email accounts successfully', async () => {
    const mockEmails = [{ id: '2', email: 'test@domain.com' }];
    (ConnectionModel.getEmailAccounts as Mock).mockResolvedValue(mockEmails);

    const req = new Request('https://test.com/api/connections/email');
    const response = await EmailConnectionController.handleGetEmailAccounts(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true, data: mockEmails });
    expect(ConnectionModel.getEmailAccounts).toHaveBeenCalledWith('ws_test_123', 'usr_test_123');
  });

  it('updates Email throttle settings', async () => {
    const req = new Request('https://test.com/api/connections/email?id=acc_2', {
      method: 'PATCH',
      body: JSON.stringify({
        dailyLimit: 100,
        isWarmup: false,
      }),
    });

    const response = await EmailConnectionController.handleUpdateEmailSettings(req, mockContext);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true, message: 'Email settings updated successfully.' });
    expect(ConnectionModel.updateEmailSettings).toHaveBeenCalledWith(
      'acc_2',
      'ws_test_123',
      'usr_test_123',
      {
        dailyLimit: 100,
        isWarmup: false,
        warmupStartedAt: null,
      }
    );
  });

  it('verifies SMTP custom setup successfully', async () => {
    const req = new Request('https://test.com/api/connections/email/test', {
      method: 'POST',
      body: JSON.stringify({
        smtpHost: 'smtp.gmail.com',
        smtpPort: 465,
        smtpSsl: true,
        smtpLogin: 'user@gmail.com',
        smtpPassword: 'secretpassword',
      }),
    });

    const response = await EmailConnectionController.handleTestEmailConnection(req);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true, message: 'SMTP settings verified successfully.' });
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
      })
    );
  });
});
