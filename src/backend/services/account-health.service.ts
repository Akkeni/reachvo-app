import { AccountHealthModel } from '../models/account-health.model';

export type SignalChannel = 'email' | 'linkedin';

export type PositiveSignalType = 'OPEN' | 'CLICK' | 'REPLY' | 'DNS_AUTH' | 'DNS_RECOVER' | 'SPAM_RECOVERY';
export type NegativeSignalType = 'BOUNCE_SOFT' | 'BOUNCE_HARD' | 'UNSUBSCRIBE' | 'LINKEDIN_WARNING' | 'LINKEDIN_RESTRICTION' | 'DNS_FAIL';

export class AccountHealthService {
  private static POINTS = {
    POSITIVE: {
      OPEN: 0.1,
      CLICK: 0.2,
      REPLY: 1.5,
      DNS_AUTH: 0,
      DNS_RECOVER: 15,
      SPAM_RECOVERY: 3,
    },
    NEGATIVE: {
      BOUNCE_SOFT: -3,
      BOUNCE_HARD: -6,
      UNSUBSCRIBE: -2,
      LINKEDIN_WARNING: -2,
      LINKEDIN_RESTRICTION: -10,
      DNS_FAIL: -15,
    },
  };

  private static THRESHOLDS = {
    WARNING: 80,
    RESTRICTED: 15,
  };

  /**
   * Records a positive engagement signal for an account
   */
  static async recordPositiveSignal(accountId: string, type: SignalChannel = 'email', signalType: PositiveSignalType = 'OPEN') {
    const points = this.POINTS.POSITIVE[signalType] || 0;
    await this.adjustHealthScore(accountId, type, points);
  }

  /**
   * Records a negative signal for an account
   */
  static async recordNegativeSignal(accountId: string, type: SignalChannel = 'email', signalType: NegativeSignalType = 'BOUNCE_SOFT') {
    const points = this.POINTS.NEGATIVE[signalType] || 0;
    await this.adjustHealthScore(accountId, type, points);
  }

  /**
   * Core logic to adjust score and update status.
   * Scopes mutations safely in tenant/workspace boundaries.
   */
  static async adjustHealthScore(accountId: string, type: SignalChannel, points: number) {
    try {
      if (type === 'email') {
        const currentData = await AccountHealthModel.getEmailAccountHealth(accountId);

        if (!currentData) return;

        let newScore = (currentData.healthScore || 0) + points;
        newScore = Math.min(100, Math.max(0, Math.round(newScore)));

        let reputationDegraded = currentData.reputationDegraded;
        if (points < 0) {
          reputationDegraded = true;
        }

        let status = 'healthy';
        if (reputationDegraded) {
          if (newScore <= this.THRESHOLDS.RESTRICTED) {
            status = 'restricted';
          } else if (newScore <= this.THRESHOLDS.WARNING) {
            status = 'warning';
          }
        }

        const updateData: any = {
          healthScore: newScore,
          healthStatus: status,
          reputationDegraded,
        };

        if (points < 0 && status !== 'healthy') {
          updateData.lastWarningAt = new Date();
        }

        await AccountHealthModel.updateEmailAccountHealth(accountId, updateData);

        console.log(`[AccountHealthService] Updated email account ${accountId}: Score ${newScore}, Status ${status}, Degraded: ${reputationDegraded}`);
      } else {
        // LinkedIn health
        const currentData = await AccountHealthModel.getLinkedInAccountHealth(accountId);

        if (!currentData) return;

        let newScore = (currentData.healthScore || 0) + points;
        newScore = Math.min(100, Math.max(0, Math.round(newScore)));

        let status = 'healthy';
        if (newScore <= this.THRESHOLDS.RESTRICTED) {
          status = 'restricted';
        } else if (newScore <= this.THRESHOLDS.WARNING) {
          status = 'warning';
        }

        const updateData: any = {
          healthScore: newScore,
          healthStatus: status,
        };

        if (points < 0 && status !== 'healthy') {
          updateData.lastWarningAt = new Date();
        }

        await AccountHealthModel.updateLinkedInAccountHealth(accountId, updateData);

        console.log(`[AccountHealthService] Updated LinkedIn account ${accountId}: Score ${newScore}, Status ${status}`);
      }
    } catch (error) {
      console.error(`[AccountHealthService] Error adjusting health score for ${type} account ${accountId}:`, error);
    }
  }

  /**
   * Updates the DNS portion of the health score based on active checks
   */
  static async updateDnsHealth(accountId: string, dnsScore: number) {
    try {
      const currentData = await AccountHealthModel.getEmailAccountDnsInfo(accountId);
      if (!currentData) return;

      const currentScore = currentData.healthScore || 0;
      const currentStatus = currentData.healthStatus;
      const reputationScore = Math.max(0, currentScore - 60);
      
      let newScore = dnsScore + reputationScore;
      newScore = Math.min(100, Math.max(0, Math.round(newScore)));

      let status = 'healthy';
      if (newScore <= this.THRESHOLDS.RESTRICTED) {
        status = 'restricted';
      } else if (newScore <= this.THRESHOLDS.WARNING) {
        status = 'warning';
      }

      if (newScore === currentScore && status === currentStatus) {
        return;
      }

      await AccountHealthModel.updateEmailAccountHealth(accountId, {
        healthScore: newScore,
        healthStatus: status,
      });
      console.log(`[AccountHealthService] Updated DNS health for account ${accountId}: New Score ${newScore}, Status ${status}`);
    } catch (error) {
      console.error(`[AccountHealthService] Error updating DNS health for account ${accountId}:`, error);
    }
  }

  /**
   * Specifically for LinkedIn account updates by Unipile ID
   */
  static async recordLinkedInSignalByUnipileId(unipileAccountId: string, signalType: NegativeSignalType) {
    try {
      const account = await AccountHealthModel.getLinkedInAccountByUnipileId(unipileAccountId);
      if (account) {
        await this.recordNegativeSignal(account.id, 'linkedin', signalType);
      }
    } catch (error) {
      console.error(`[AccountHealthService] Error mapping Unipile account ${unipileAccountId}:`, error);
    }
  }
}
