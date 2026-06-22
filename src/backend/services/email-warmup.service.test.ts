import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { EmailWarmupService } from './email-warmup.service';
import { callFastAPI } from '@/lib/internal-api/client';

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

describe('EmailWarmupService - AI Centralization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('delegates starter content generation exclusively to FastAPI Gateway', async () => {
    (callFastAPI as Mock).mockResolvedValue({
      subject: 'Custom AI Subject',
      body: 'Custom AI Body content.',
    });

    const result = await EmailWarmupService.generateWarmupContent();

    expect(result).toEqual({
      subject: 'Custom AI Subject',
      body: 'Custom AI Body content.',
    });
    
    expect(callFastAPI).toHaveBeenCalledWith('/internal/warmup/generate-starter', {});
  });

  it('delegates reply content generation exclusively to FastAPI Gateway', async () => {
    (callFastAPI as Mock).mockResolvedValue({
      reply_body: 'AI Reply body.',
    });

    const result = await EmailWarmupService.generateWarmupReply('Original Subject', 'Original Body');

    expect(result).toBe('AI Reply body.');
    expect(callFastAPI).toHaveBeenCalledWith('/internal/warmup/generate-reply', {
      subject: 'Original Subject',
      body: 'Original Body',
    });
  });
});
