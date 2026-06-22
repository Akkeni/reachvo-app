export interface SafetyLimitsParams {
  healthScore: number;
  isWarmup: boolean;
  warmupStartedAt: Date | null;
  baseLimit: number;
  rampRate?: number;
}

export class OutreachGuardService {
  /** Hard LinkedIn policy ceiling to avoid account detection / bans */
  static readonly MAX_SAFE_DAILY_INVITES = 40;
  
  /** Spacing interval in seconds between consecutive messages */
  static readonly SEND_SPACING_SECONDS = 60;

  /**
   * Evaluates and scales action limits based on reputation score and warmup schedules.
   * Incorporates an absolute safety cap.
   */
  static calculateEffectiveLimit(params: SafetyLimitsParams): number {
    const { healthScore, isWarmup, warmupStartedAt, baseLimit, rampRate = 5 } = params;

    let limit = baseLimit;

    // 1. Calculate warmup scaling if active
    if (isWarmup && warmupStartedAt) {
      const msElapsed = Date.now() - new Date(warmupStartedAt).getTime();
      const daysElapsed = Math.max(0, Math.floor(msElapsed / (1000 * 60 * 60 * 24)));
      
      const warmupCap = 10 + (daysElapsed * rampRate);
      const warmupFactor = Math.min(1.0, warmupCap / baseLimit);
      limit = Math.max(1, Math.floor(baseLimit * warmupFactor));
    }

    // 2. Adjust for health score reputation penalty (e.g. 50% health = half sending limit)
    const healthMultiplier = Math.max(0.1, healthScore / 100);
    limit = Math.max(1, Math.floor(limit * healthMultiplier));

    // 3. Enforce the hard ceiling boundary
    return Math.min(limit, OutreachGuardService.MAX_SAFE_DAILY_INVITES);
  }

  /**
   * Checks if the minimum required spacing interval has elapsed since the last outbound action.
   */
  static isGlobalActivitySpacingPassed(lastSentAt: Date | null | undefined): boolean {
    if (!lastSentAt) return true;

    const msElapsed = Date.now() - new Date(lastSentAt).getTime();
    const secondsElapsed = msElapsed / 1000;
    
    return secondsElapsed >= OutreachGuardService.SEND_SPACING_SECONDS;
  }
}
