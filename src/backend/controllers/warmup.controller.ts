import { NextResponse } from 'next/server';
import { z } from 'zod';
import { WarmupModel } from '../models/warmup.model';
import { DnsWarmupCheckerService } from '../services/dns-warmup-checker.service';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

const ToggleWarmupSchema = z.object({
  warmupEnabled: z.boolean(),
});

const UpdateSettingsSchema = z.object({
  initialTarget: z.number().int().min(1).max(50).optional(),
  rampUpIncrement: z.number().int().min(1).max(20).optional(),
  maxDailyLimit: z.number().int().min(1).max(200).optional(),
  mailgunDomain: z.string().nullable().optional(),
  mailgunApiKey: z.string().nullable().optional(),
});

const ToggleAdminSeederSchema = z.object({
  userEmailAccountId: z.string(),
  warmupEnabled: z.boolean().optional(),
});

export class WarmupController {
  /**
   * GET /api/warmup/overview
   */
  static async getOverview(workspaceId: string, userId: string) {
    try {
      const emailAccounts = await WarmupModel.getConnectedEmailAccountsByUserId(workspaceId, userId);
      const emailAccountIds = emailAccounts.map((a) => a.id);
      
      const warmupAccounts = await WarmupModel.getWarmupAccountsByIds(emailAccountIds);
      const warmupAccountIds = warmupAccounts.map((a) => a.id);

      const [dailyStats, lifetimeStats, activeThreadsCount] = await Promise.all([
        WarmupModel.getWarmupDailyStats(warmupAccountIds),
        WarmupModel.getWarmupLifetimeStats(warmupAccountIds),
        WarmupModel.getWarmupActiveThreadsCount(warmupAccountIds),
      ]);

      return NextResponse.json({
        daily: dailyStats,
        lifetime: lifetimeStats,
        activeThreadsCount,
      });
    } catch (err: any) {
      console.error('[WarmupController] Failed to get overview stats:', sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch overview stats' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/accounts
   */
  static async getAccounts(workspaceId: string, userId: string) {
    try {
      const emailAccounts = await WarmupModel.getConnectedEmailAccountsByUserId(workspaceId, userId);
      const accountsList = [];

      for (const emailAcc of emailAccounts) {
        const warmupAcc = await WarmupModel.getWarmupAccountByEmailAccountId(emailAcc.id);
        accountsList.push({
          emailAccountId: emailAcc.id,
          email: emailAcc.email,
          displayName: emailAcc.displayName,
          provider: emailAcc.provider,
          profilePic: emailAcc.profilePic,
          healthScore: emailAcc.healthScore,
          warmup: warmupAcc
            ? {
                id: warmupAcc.id,
                warmupEnabled: warmupAcc.warmupEnabled,
                warmupStage: warmupAcc.warmupStage,
                initialTarget: warmupAcc.initialTarget,
                maxDailyLimit: warmupAcc.maxDailyLimit,
                rampUpIncrement: warmupAcc.rampUpIncrement,
                warmupStartedAt: warmupAcc.warmupStartedAt,
                warmupPausedUntil: warmupAcc.warmupPausedUntil,
              }
            : null,
        });
      }

      return NextResponse.json(accountsList);
    } catch (err: any) {
      console.error('[WarmupController] Failed to get warmup accounts:', sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch warmup accounts' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/accounts/:id/stats
   */
  static async getAccountStats(workspaceId: string, accountId: string) {
    try {
      const account = await WarmupModel.getWarmupAccountWithCredentials(accountId);
      if (!account || account.workspaceId !== workspaceId) {
        return NextResponse.json({ error: 'Warmup account not found' }, { status: 404 });
      }

      const [history, lifetime, receivedLifetime] = await Promise.all([
        WarmupModel.getWarmupAccountHistoricalStats(accountId, 30),
        WarmupModel.getWarmupLifetimeLogStats(accountId),
        WarmupModel.getWarmupAccountReceivedLifetimeStats(accountId),
      ]);

      return NextResponse.json({
        history,
        lifetime,
        receivedLifetime,
      });
    } catch (err: any) {
      console.error(`[WarmupController] Failed to get stats for account ${accountId}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch account stats' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/accounts/:id/logs
   */
  static async getAccountLogs(workspaceId: string, accountId: string) {
    try {
      const account = await WarmupModel.getWarmupAccountWithCredentials(accountId);
      if (!account || account.workspaceId !== workspaceId) {
        return NextResponse.json({ error: 'Warmup account not found' }, { status: 404 });
      }

      const [activities, threads, providerBreakdown] = await Promise.all([
        WarmupModel.getRecentWarmupActivities(accountId, 20),
        WarmupModel.getRecentWarmupThreadsForAccount(accountId, 20),
        WarmupModel.getWarmupProviderBreakdown(accountId),
      ]);

      return NextResponse.json({
        activities,
        threads,
        providerBreakdown,
      });
    } catch (err: any) {
      console.error(`[WarmupController] Failed to get logs for account ${accountId}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch account logs' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/accounts/:id/dns
   */
  static async getAccountDns(workspaceId: string, accountId: string) {
    try {
      const account = await WarmupModel.getWarmupAccountWithCredentials(accountId);
      if (!account || account.workspaceId !== workspaceId) {
        return NextResponse.json({ error: 'Warmup account not found' }, { status: 404 });
      }

      const domain = account.email.split('@')[1];
      const dnsScore = await DnsWarmupCheckerService.getAuthScore(domain || '');

      return NextResponse.json(dnsScore);
    } catch (err: any) {
      console.error(`[WarmupController] Failed to get DNS details for account ${accountId}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch DNS details' }, { status: 500 });
    }
  }

  /**
   * PATCH /api/warmup/accounts/:id/toggle
   */
  static async toggleWarmup(workspaceId: string, userId: string, accountId: string, payload: unknown) {
    const parsed = ToggleWarmupSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const account = await WarmupModel.getWarmupAccountWithCredentials(accountId);
      if (!account || account.workspaceId !== workspaceId) {
        return NextResponse.json({ error: 'Warmup account not found' }, { status: 404 });
      }

      await WarmupModel.updateWarmupAccount(workspaceId, userId, accountId, {
        warmupEnabled: parsed.data.warmupEnabled,
      });

      if (account.userEmailAccountId) {
        await WarmupModel.updateUserEmailAccountAutoWarmup(workspaceId, userId, account.userEmailAccountId, parsed.data.warmupEnabled);
      }

      return NextResponse.json({ success: true, warmupEnabled: parsed.data.warmupEnabled });
    } catch (err: any) {
      console.error(`[WarmupController] Failed to toggle warmup for account ${accountId}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to toggle warmup' }, { status: 500 });
    }
  }

  /**
   * PATCH /api/warmup/accounts/:id/settings
   */
  static async updateSettings(workspaceId: string, userId: string, accountId: string, payload: unknown) {
    const parsed = UpdateSettingsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const account = await WarmupModel.getWarmupAccountWithCredentials(accountId);
      if (!account || account.workspaceId !== workspaceId) {
        return NextResponse.json({ error: 'Warmup account not found' }, { status: 404 });
      }

      const result = await WarmupModel.updateWarmupAccount(workspaceId, userId, accountId, parsed.data);
      return NextResponse.json({
        success: true,
        settings: {
          initialTarget: result.initialTarget,
          rampUpIncrement: result.rampUpIncrement,
          maxDailyLimit: result.maxDailyLimit,
          mailgunDomain: result.mailgunDomain,
        },
      });
    } catch (err: any) {
      console.error(`[WarmupController] Failed to update settings for account ${accountId}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/admin/seeders
   */
  static async getAdminSeeders() {
    try {
      const seeders = await WarmupModel.getAdminWarmupSeeders();
      return NextResponse.json(seeders);
    } catch (err: any) {
      console.error('[WarmupController] Failed to get admin seeders:', sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch admin seeders' }, { status: 500 });
    }
  }

  /**
   * GET /api/warmup/admin/eligible-emails
   */
  static async getEligibleEmails() {
    try {
      const emails = await WarmupModel.getEligibleEmailsForSeeders();
      return NextResponse.json(emails);
    } catch (err: any) {
      console.error('[WarmupController] Failed to get eligible emails:', sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to fetch eligible emails' }, { status: 500 });
    }
  }

  /**
   * POST /api/warmup/admin/seeders
   */
  static async toggleAdminSeeder(workspaceId: string, userId: string, payload: unknown) {
    const parsed = ToggleAdminSeederSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      await WarmupModel.toggleAdminWarmupSeeder(workspaceId, userId, parsed.data.userEmailAccountId, parsed.data.warmupEnabled);
      return NextResponse.json({ success: true });
    } catch (err: any) {
      console.error('[WarmupController] Failed to toggle admin seeder:', sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to toggle admin seeder' }, { status: 500 });
    }
  }

  /**
   * DELETE /api/warmup/admin/seeders/:id
   */
  static async deleteAdminSeeder(workspaceId: string, userId: string, id: string) {
    try {
      await WarmupModel.deleteAdminWarmupSeeder(workspaceId, userId, id);
      return NextResponse.json({ success: true });
    } catch (err: any) {
      console.error(`[WarmupController] Failed to delete admin seeder ${id}:`, sanitizeLogErrorMessage(err.message));
      return NextResponse.json({ error: 'Failed to delete admin seeder' }, { status: 500 });
    }
  }
}
