import { describe, it, expect } from 'vitest';
import { OutreachGuardService } from './outreach-guard.service';
import { calculateJitterMs } from '@/lib/utils/jitter';

describe('Outreach Guard Service & Jitter Utilities', () => {
  describe('OutreachGuardService.calculateEffectiveLimit', () => {
    it('should return baseLimit for healthy non-warmup account', () => {
      const limit = OutreachGuardService.calculateEffectiveLimit({
        healthScore: 100,
        isWarmup: false,
        warmupStartedAt: null,
        baseLimit: 30,
      });
      expect(limit).toBe(30);
    });

    it('should apply reputation penalty based on healthScore', () => {
      const limit = OutreachGuardService.calculateEffectiveLimit({
        healthScore: 50, // 50% health
        isWarmup: false,
        warmupStartedAt: null,
        baseLimit: 30,
      });
      expect(limit).toBe(15);
    });

    it('should apply warmup limit scaling based on days elapsed', () => {
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

      const limit = OutreachGuardService.calculateEffectiveLimit({
        healthScore: 100,
        isWarmup: true,
        warmupStartedAt: fiveDaysAgo,
        baseLimit: 50,
        rampRate: 5, // Starts at 10 + 5 * 5 = 35 max cap
      });
      // baseLimit 50 * (35/50) = 35
      expect(limit).toBe(35);
    });

    it('should cap all scaled values to the hard safety ceiling (40)', () => {
      const limit = OutreachGuardService.calculateEffectiveLimit({
        healthScore: 100,
        isWarmup: false,
        warmupStartedAt: null,
        baseLimit: 100, // Unsafe base limit
      });
      expect(limit).toBe(40);
    });
  });

  describe('OutreachGuardService.isGlobalActivitySpacingPassed', () => {
    it('should return true if lastSentAt is null or undefined', () => {
      expect(OutreachGuardService.isGlobalActivitySpacingPassed(null)).toBe(true);
      expect(OutreachGuardService.isGlobalActivitySpacingPassed(undefined)).toBe(true);
    });

    it('should return false if lastSentAt is very recent (e.g. 10s ago)', () => {
      const tenSecsAgo = new Date();
      tenSecsAgo.setSeconds(tenSecsAgo.getSeconds() - 10);
      expect(OutreachGuardService.isGlobalActivitySpacingPassed(tenSecsAgo)).toBe(false);
    });

    it('should return true if lastSentAt is older than sending spacing (e.g. 70s ago)', () => {
      const seventySecsAgo = new Date();
      seventySecsAgo.setSeconds(seventySecsAgo.getSeconds() - 70);
      expect(OutreachGuardService.isGlobalActivitySpacingPassed(seventySecsAgo)).toBe(true);
    });
  });

  describe('calculateJitterMs', () => {
    it('should compute delay strictly between 10% and 30% of base interval', () => {
      const baseMs = 10000;
      for (let i = 0; i < 20; i++) {
        const jitter = calculateJitterMs(baseMs);
        expect(jitter).toBeGreaterThanOrEqual(1000);
        expect(jitter).toBeLessThanOrEqual(3000);
      }
    });

    it('should handle zero or negative input gracefully', () => {
      expect(calculateJitterMs(0)).toBe(0);
      expect(calculateJitterMs(-500)).toBe(0);
    });
  });
});
