import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import crypto from 'crypto';
import { UnipileWebhookController } from './unipile-webhook.controller';
import { CampaignModel } from '@/backend/models/campaign.model';

vi.mock('@/backend/models/campaign.model', () => ({
  CampaignModel: {
    getContactsByUnipileInfo: vi.fn(),
    updateContactConnectionStatus: vi.fn(),
    accelerateConditionsByContactId: vi.fn(),
    getCampaignProgressByUnipileInfo: vi.fn(),
    updateProgressStatus: vi.fn(),
    updateLinkedInAccountStatus: vi.fn(),
    getWorkspaceIdByLinkedInUnipileAccountId: vi.fn(),
  },
}));

describe('UnipileWebhookController', () => {
  const secretKey = 'test_webhook_secret';

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.UNIPILE_WEBHOOK_SECRET = secretKey;
  });

  const generateSignatureHeader = (timestamp: string, body: string, secret: string) => {
    const signedPayload = `${timestamp}.${body}`;
    const computedSignature = crypto
      .createHmac('sha256', secret)
      .update(signedPayload)
      .digest('hex');
    return `t=${timestamp},v0=${computedSignature}`;
  };

  it('verifies a valid HMAC signature successfully', () => {
    const body = JSON.stringify({ event: 'ping' });
    const ts = '1620000000';
    const sigHeader = generateSignatureHeader(ts, body, secretKey);
    const result = UnipileWebhookController.verifySignature(sigHeader, body, secretKey);
    expect(result).toBe(true);
  });

  it('rejects an invalid signature', () => {
    const body = JSON.stringify({ event: 'ping' });
    const ts = '1620000000';
    const sigHeader = generateSignatureHeader(ts, body, 'wrong_secret');
    const result = UnipileWebhookController.verifySignature(sigHeader, body, secretKey);
    expect(result).toBe(false);
  });

  it('handles verification ping safely', async () => {
    delete process.env.UNIPILE_WEBHOOK_SECRET;
    const rawBody = '{}';
    const headers = new Headers();
    const response = await UnipileWebhookController.handleWebhook(rawBody, headers);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true });
  });

  it('processes relation acceptance event', async () => {
    const bodyObj = {
      event: 'connection.accepted',
      account_id: 'acc_123',
      user_id: 'linkedin_member_456',
    };
    const bodyStr = JSON.stringify(bodyObj);
    const sigHeader = generateSignatureHeader('1620000000', bodyStr, secretKey);
    const headers = new Headers({ 'unipile-signature': sigHeader });

    (CampaignModel.getWorkspaceIdByLinkedInUnipileAccountId as Mock).mockResolvedValue('ws_789');
    (CampaignModel.getContactsByUnipileInfo as Mock).mockResolvedValue([{ id: 'contact_111' }]);

    const response = await UnipileWebhookController.handleWebhook(bodyStr, headers);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true });
    expect(CampaignModel.updateContactConnectionStatus).toHaveBeenCalledWith('contact_111', 'connected');
    expect(CampaignModel.accelerateConditionsByContactId).toHaveBeenCalledWith('contact_111', 'ws_789');
  });

  it('processes message received reply event', async () => {
    const bodyObj = {
      event: 'message.new',
      account_id: 'acc_123',
      payload: {
        is_sender: false,
        chat_id: 'chat_999',
        sender_id: 'linkedin_member_456',
      },
    };
    const bodyStr = JSON.stringify(bodyObj);
    const sigHeader = generateSignatureHeader('1620000000', bodyStr, secretKey);
    const headers = new Headers({ 'unipile-signature': sigHeader });

    (CampaignModel.getWorkspaceIdByLinkedInUnipileAccountId as Mock).mockResolvedValue('ws_789');
    (CampaignModel.getCampaignProgressByUnipileInfo as Mock).mockResolvedValue([{ id: 'progress_888' }]);
    (CampaignModel.getContactsByUnipileInfo as Mock).mockResolvedValue([{ id: 'contact_111' }]);

    const response = await UnipileWebhookController.handleWebhook(bodyStr, headers);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true });
    expect(CampaignModel.updateProgressStatus).toHaveBeenCalledWith('progress_888', expect.any(Object));
    expect(CampaignModel.accelerateConditionsByContactId).toHaveBeenCalledWith('contact_111', 'ws_789');
  });

  it('processes account disconnected status event', async () => {
    const bodyObj = {
      event: 'account.status.disconnected',
      account_id: 'acc_123',
    };
    const bodyStr = JSON.stringify(bodyObj);
    const sigHeader = generateSignatureHeader('1620000000', bodyStr, secretKey);
    const headers = new Headers({ 'unipile-signature': sigHeader });

    (CampaignModel.getWorkspaceIdByLinkedInUnipileAccountId as Mock).mockResolvedValue('ws_789');

    const response = await UnipileWebhookController.handleWebhook(bodyStr, headers);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ success: true });
    expect(CampaignModel.updateLinkedInAccountStatus).toHaveBeenCalledWith('acc_123', 'disconnected');
  });
});
