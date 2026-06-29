import { promises as dns } from 'dns';
import { getRedisConnection } from '@/lib/queue/redis';

export class DnsWarmupCheckerService {
  private static TTL_SECONDS = 3600; // 1 hour TTL for DNS caching

  private static getRedis() {
    return getRedisConnection();
  }

  /**
   * Check SPF record for a domain.
   */
  static async checkSPF(domain: string): Promise<boolean> {
    try {
      const records = await dns.resolveTxt(domain);
      for (const recordArray of records) {
        const record = recordArray.join('');
        if (record.startsWith('v=spf1')) {
          return true;
        }
      }
    } catch (error: any) {
      if (error.code !== 'ENODATA' && error.code !== 'ENOTFOUND') {
        console.error(`[DnsWarmupChecker] Error checking SPF for ${domain}:`, error.message);
      }
    }
    return false;
  }

  /**
   * Check DKIM record for a domain.
   */
  static async checkDKIM(domain: string, selector: string = 'default'): Promise<boolean> {
    const selectors = [selector, 'google', 'selector1', 'mail', 's1', 'k1'];
    
    for (const sel of selectors) {
      try {
        const recordName = `${sel}._domainkey.${domain}`;
        const records = await dns.resolveTxt(recordName);
        for (const recordArray of records) {
          const record = recordArray.join('');
          if (record.includes('p=') || record.includes('v=DKIM1')) {
            return true;
          }
        }
      } catch (error) {
        // Ignore ENODATA/ENOTFOUND as we are guessing selectors
      }
    }
    return false;
  }

  /**
   * Check DMARC record for a domain.
   */
  static async checkDMARC(domain: string): Promise<boolean> {
    try {
      const recordName = `_dmarc.${domain}`;
      const records = await dns.resolveTxt(recordName);
      for (const recordArray of records) {
        const record = recordArray.join('');
        if (record.startsWith('v=DMARC1')) {
          return true;
        }
      }
    } catch (error: any) {
      if (error.code !== 'ENODATA' && error.code !== 'ENOTFOUND') {
        console.error(`[DnsWarmupChecker] Error checking DMARC for ${domain}:`, error.message);
      }
    }
    return false;
  }

  /**
   * Check MX records for a domain.
   */
  static async checkMX(domain: string): Promise<boolean> {
    try {
      const records = await dns.resolveMx(domain);
      return records && records.length > 0;
    } catch (error: any) {
      if (error.code !== 'ENODATA' && error.code !== 'ENOTFOUND') {
        console.error(`[DnsWarmupChecker] Error checking MX for ${domain}:`, error.message);
      }
    }
    return false;
  }

  /**
   * Get the authentication score for a domain.
   * Caches the result in Redis to avoid redundant lookups across multiple worker processes.
   */
  static async getAuthScore(domain: string): Promise<{
    spf: boolean;
    dkim: boolean;
    dmarc: boolean;
    mx: boolean;
    score: number;
  }> {
    if (!domain) {
      return { spf: false, dkim: false, dmarc: false, mx: false, score: 0 };
    }
    
    const cleanDomain = domain.toLowerCase().trim();
    
    const PUBLIC_DOMAINS = new Set([
      'gmail.com',
      'googlemail.com',
      'outlook.com',
      'hotmail.com',
      'live.com',
      'msn.com',
      'yahoo.com',
      'ymail.com',
      'icloud.com',
      'me.com',
      'aol.com',
      'zoho.com',
      'protonmail.com',
      'proton.me',
      'gmx.com',
      'mail.com'
    ]);

    if (PUBLIC_DOMAINS.has(cleanDomain)) {
      return { spf: true, dkim: true, dmarc: true, mx: true, score: 4 };
    }
    
    const redis = this.getRedis();
    const cacheKey = `warmup:dns:${cleanDomain}`;
    const isRedisReady = redis.status === 'ready';

    if (isRedisReady) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (err) {
        console.error('[DnsWarmupChecker] Redis cache read error:', err);
      }
    }

    const spf = await this.checkSPF(cleanDomain);
    const dkim = await this.checkDKIM(cleanDomain);
    const dmarc = await this.checkDMARC(cleanDomain);
    const mx = await this.checkMX(cleanDomain);

    let score = 0;
    if (spf) score += 1;
    if (dkim) score += 1;
    if (dmarc) score += 1;
    if (mx) score += 1;

    const result = { spf, dkim, dmarc, mx, score };
    
    if (isRedisReady) {
      try {
        await redis.setex(cacheKey, this.TTL_SECONDS, JSON.stringify(result));
      } catch (err) {
        console.error('[DnsWarmupChecker] Redis cache write error:', err);
      }
    }

    return result;
  }
}
