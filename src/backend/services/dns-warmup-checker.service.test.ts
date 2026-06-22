import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { DnsWarmupCheckerService } from './dns-warmup-checker.service';
import { promises as dns } from 'dns';

vi.mock('dns', () => ({
  promises: {
    resolveTxt: vi.fn(),
    resolveMx: vi.fn(),
  },
}));

const mockRedis = {
  get: vi.fn(),
  setex: vi.fn(),
};

vi.mock('@/lib/queue/redis', () => ({
  getRedisConnection: vi.fn(() => mockRedis),
}));

describe('DnsWarmupCheckerService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAuthScore', () => {
    it('short-circuits and returns score 4 for public domains like gmail.com', async () => {
      const result = await DnsWarmupCheckerService.getAuthScore('gmail.com');
      expect(result).toEqual({ spf: true, dkim: true, dmarc: true, mx: true, score: 4 });
      expect(dns.resolveTxt).not.toHaveBeenCalled();
    });

    it('uses cached results if present in Redis', async () => {
      const mockResult = { spf: true, dkim: false, dmarc: true, mx: true, score: 3 };
      (mockRedis.get as Mock).mockResolvedValue(JSON.stringify(mockResult));

      const result = await DnsWarmupCheckerService.getAuthScore('mycompany.com');
      expect(result).toEqual(mockResult);
      expect(mockRedis.get).toHaveBeenCalledWith('warmup:dns:mycompany.com');
      expect(dns.resolveTxt).not.toHaveBeenCalled();
    });

    it('performs DNS lookups, updates cache, and returns computed score if cache is empty', async () => {
      (mockRedis.get as Mock).mockResolvedValue(null);
      
      // Mock SPF txt record
      (dns.resolveTxt as Mock).mockImplementation((recordName: string) => {
        if (recordName === 'mycompany.com') {
          return Promise.resolve([['v=spf1 include:_spf.google.com ~all']]);
        }
        if (recordName.includes('_dmarc')) {
          return Promise.resolve([['v=DMARC1; p=reject']]);
        }
        return Promise.reject(new Error('not found'));
      });
      (dns.resolveMx as Mock).mockResolvedValue([{ exchange: 'mail.mycompany.com', priority: 10 }]);

      const result = await DnsWarmupCheckerService.getAuthScore('mycompany.com');

      expect(result.spf).toBe(true);
      expect(result.dmarc).toBe(true);
      expect(result.mx).toBe(true);
      expect(result.dkim).toBe(false); // Guessing selectors failed
      expect(result.score).toBe(3);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        'warmup:dns:mycompany.com',
        3600,
        JSON.stringify({ spf: true, dkim: false, dmarc: true, mx: true, score: 3 })
      );
    });
  });
});
