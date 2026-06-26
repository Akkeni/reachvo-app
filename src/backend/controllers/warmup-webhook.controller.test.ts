import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { WarmupWebhookController } from './warmup-webhook.controller';
import { WarmupWebhookService } from '../services/warmup-webhook.service';

vi.mock('../services/warmup-webhook.service', () => ({
  WarmupWebhookService: {
    verifySignature: vi.fn(),
    checkAndMarkDuplicate: vi.fn(),
    processWebhookPayload: vi.fn(),
  },
}));

describe('WarmupWebhookController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects requests with invalid Mailgun signatures', async () => {
    (WarmupWebhookService.verifySignature as Mock).mockReturnValue(false);

    const formData = new FormData();
    formData.append('token', 'invalid_token');
    formData.append('timestamp', '123456');
    formData.append('signature', 'invalid_sig');

    const request = new Request('https://test.com/api/webhooks/warmup', {
      method: 'POST',
      body: formData,
    });

    const response = await WarmupWebhookController.handleMailgunInbound(request);
    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data.error).toBe('Invalid signature');
    expect(WarmupWebhookService.verifySignature).toHaveBeenCalledWith('123456', 'invalid_token', 'invalid_sig');
  });

  it('returns received: true for duplicate webhooks without reprocessing', async () => {
    (WarmupWebhookService.verifySignature as Mock).mockReturnValue(true);
    (WarmupWebhookService.checkAndMarkDuplicate as Mock).mockResolvedValue(true);

    const formData = new FormData();
    formData.append('token', 'dup_token');
    formData.append('timestamp', '123456');
    formData.append('signature', 'sig_ok');

    const request = new Request('https://test.com/api/webhooks/warmup', {
      method: 'POST',
      body: formData,
    });

    const response = await WarmupWebhookController.handleMailgunInbound(request);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ received: true, duplicate: true });
    expect(WarmupWebhookService.processWebhookPayload).not.toHaveBeenCalled();
  });

  it('processes valid Mailgun webhooks successfully', async () => {
    (WarmupWebhookService.verifySignature as Mock).mockReturnValue(true);
    (WarmupWebhookService.checkAndMarkDuplicate as Mock).mockResolvedValue(false);
    (WarmupWebhookService.processWebhookPayload as Mock).mockResolvedValue({ success: true, reason: 'processed' });

    const formData = new FormData();
    formData.append('token', 'new_token');
    formData.append('timestamp', '123456');
    formData.append('signature', 'sig_ok');
    formData.append('message-headers', '[]');
    formData.append('sender', 'sender@test.com');
    formData.append('recipient', 'recipient@test.com');
    formData.append('subject', 'Warmup test');
    formData.append('body-plain', 'Hello world');
    formData.append('Message-Id', 'msg_123');

    const request = new Request('https://test.com/api/webhooks/warmup', {
      method: 'POST',
      body: formData,
    });

    const response = await WarmupWebhookController.handleMailgunInbound(request);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toEqual({ received: true, success: true, reason: 'processed' });
    expect(WarmupWebhookService.processWebhookPayload).toHaveBeenCalledWith({
      senderEmail: 'sender@test.com',
      recipientEmail: 'recipient@test.com',
      messageHeadersStr: '[]',
      subject: 'Warmup test',
      body: 'Hello world',
      messageId: 'msg_123',
    });
  });
});
