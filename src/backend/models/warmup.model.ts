import { prisma } from '@/lib/prisma';
import { encrypt, decrypt, ACTIVE_KEY_ID } from '@/lib/utils/crypto';

export class WarmupModel {
  /**
   * Helper to write an audit log entry.
   */
  private static async writeAuditLog(workspaceId: string, userId: string | null, event: string, status: 'success' | 'error', payload: any = {}, errorMessage?: string | null) {
    try {
      await prisma.campaignAuditLog.create({
        data: {
          workspaceId,
          userId,
          event,
          status,
          payload: payload ? JSON.parse(JSON.stringify(payload)) : null,
          errorMessage,
        },
      });
    } catch (err) {
      console.error('[WarmupModel] Failed to write CampaignAuditLog:', err);
    }
  }

  /**
   * Fetch a warmup account along with its credentials.
   * Decrypts credentials (mailgunApiKeyEncrypted, smtpPassword, imapPassword) in place.
   */
  static async getWarmupAccountWithCredentials(id: string) {
    const account = await prisma.warmupAccount.findUnique({
      where: { id },
      include: {
        emailAccount: true,
      },
    });

    if (!account) return null;

    // Decrypt Mailgun API Key
    let decryptedMailgunApiKey = null;
    if (account.mailgunApiKeyEncrypted) {
      try {
        decryptedMailgunApiKey = decrypt(account.mailgunApiKeyEncrypted, account.encryptionKeyId);
      } catch (err) {
        console.error(`[WarmupModel] Error decrypting mailgun api key for account ${id}:`, err);
      }
    }

    // Decrypt SMTP/IMAP Passwords if they exist
    let decryptedSmtpPassword = null;
    let decryptedImapPassword = null;
    if (account.emailAccount) {
      if (account.emailAccount.smtpPassword) {
        try {
          decryptedSmtpPassword = decrypt(account.emailAccount.smtpPassword, account.emailAccount.encryptionKeyId);
        } catch (err) {
          console.error(`[WarmupModel] Error decrypting SMTP password for email account ${account.emailAccount.id}:`, err);
        }
      }
      if (account.emailAccount.imapPassword) {
        try {
          decryptedImapPassword = decrypt(account.emailAccount.imapPassword, account.emailAccount.encryptionKeyId);
        } catch (err) {
          console.error(`[WarmupModel] Error decrypting IMAP password for email account ${account.emailAccount.id}:`, err);
        }
      }
    }

    return {
      ...account,
      mailgunApiKey: decryptedMailgunApiKey,
      emailAccount: account.emailAccount
        ? {
            ...account.emailAccount,
            smtpPassword: decryptedSmtpPassword,
            imapPassword: decryptedImapPassword,
          }
        : null,
    };
  }

  static async insertWarmupThread(data: {
    workspaceId: string;
    trackingId: string;
    initiatorAccountId: string;
    responderAccountId: string;
    status?: string;
    replyCount?: number;
    maxReplies?: number;
    lastMessageAt?: Date;
  }) {
    return prisma.warmupThread.create({
      data: {
        workspaceId: data.workspaceId,
        trackingId: data.trackingId,
        initiatorAccountId: data.initiatorAccountId,
        responderAccountId: data.responderAccountId,
        status: data.status || 'active',
        replyCount: data.replyCount || 0,
        maxReplies: data.maxReplies || 3,
        lastMessageAt: data.lastMessageAt || new Date(),
      },
    });
  }

  static async insertWarmupDailyLog(data: {
    workspaceId: string;
    senderAccountId: string;
    recipientAccountId: string;
    warmupThreadId?: string | null;
    mailgunMessageId?: string | null;
    status?: string;
    sentAt?: Date;
    logDate?: Date;
  }) {
    const logDate = data.logDate || new Date();
    // Normalize to date-only representation (start of day)
    const normalizedLogDate = new Date(logDate.getFullYear(), logDate.getMonth(), logDate.getDate());

    return prisma.warmupDailyLog.create({
      data: {
        workspaceId: data.workspaceId,
        senderAccountId: data.senderAccountId,
        recipientAccountId: data.recipientAccountId,
        warmupThreadId: data.warmupThreadId,
        mailgunMessageId: data.mailgunMessageId,
        status: data.status || 'sent',
        sentAt: data.sentAt || new Date(),
        logDate: normalizedLogDate,
      },
    });
  }

  static async updateWarmupDailyLog(logId: string, updates: {
    status?: string;
    repliedAt?: Date | null;
    openedAt?: Date | null;
    landingCategory?: string | null;
    mailgunMessageId?: string | null;
    isSpam?: boolean;
    warmupThreadId?: string | null;
    sentAt?: Date;
  }) {
    return prisma.warmupDailyLog.update({
      where: { id: logId },
      data: updates,
    });
  }

  static async getThreadByTrackingId(trackingId: string) {
    return prisma.warmupThread.findFirst({
      where: {
        OR: [
          { trackingId },
          { id: trackingId },
        ],
      },
    });
  }

  static async markDailyLogReplied(warmupThreadId: string) {
    return prisma.warmupDailyLog.updateMany({
      where: {
        warmupThreadId,
        status: { in: ['sent', 'moved_from_spam'] },
      },
      data: {
        status: 'replied',
        repliedAt: new Date(),
      },
    });
  }

  static async updateThreadStatusAndReplyCount(threadId: string, status: string) {
    return prisma.warmupThread.update({
      where: { id: threadId },
      data: {
        replyCount: { increment: 1 },
        status,
        lastMessageAt: new Date(),
      },
    });
  }

  static async getActiveWarmupAccounts() {
    return prisma.warmupAccount.findMany({
      where: {
        warmupEnabled: true,
        deletedAt: null,
      },
      include: {
        emailAccount: {
          select: {
            userId: true,
          },
        },
      },
    });
  }

  static async getTodaySentCount(accountId: string) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    return prisma.warmupDailyLog.count({
      where: {
        senderAccountId: accountId,
        logDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
        status: { in: ['queued', 'sent', 'replied'] },
      },
    });
  }

  static async getSentCountSince(accountId: string, sinceDate: Date) {
    return prisma.warmupDailyLog.count({
      where: {
        senderAccountId: accountId,
        sentAt: { gte: sinceDate },
        status: { in: ['queued', 'sent', 'replied'] },
      },
    });
  }

  /**
   * Safe random peer matching with 12h reuse cooldown.
   * Prevents matching peers in same workspace.
   */
  static async getAvailablePeer(senderAccountId: string) {
    const sender = await prisma.warmupAccount.findUnique({
      where: { id: senderAccountId },
      include: { emailAccount: true },
    });

    if (!sender || sender.isInternalSeed) {
      return null;
    }

    const roll = Math.random();
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);

    // Fetch IDs of peers contacted by sender in last 12 hours
    const logsLast12Hours = await prisma.warmupDailyLog.findMany({
      where: {
        senderAccountId,
        sentAt: { gte: twelveHoursAgo },
      },
      select: { recipientAccountId: true },
    });
    const excludedRecipientIds = logsLast12Hours.map((l) => l.recipientAccountId);
    excludedRecipientIds.push(senderAccountId); // Exclude self

    // ─── 1. Constant 15% Admin Premium Seeder Check ────────────────────────────────
    if (roll < 0.15) {
      const adminSeedsCount = await prisma.warmupAccount.count({
        where: {
          warmupEnabled: true,
          isInternalSeed: true,
          deletedAt: null,
          emailAccount: { provider: { not: null as any } },
          id: { notIn: excludedRecipientIds },
          email: { not: sender.email },
        },
      });

      if (adminSeedsCount > 0) {
        const randomIndex = Math.floor(Math.random() * adminSeedsCount);
        const adminSeed = await prisma.warmupAccount.findFirst({
          where: {
            warmupEnabled: true,
            isInternalSeed: true,
            deletedAt: null,
            emailAccount: { provider: { not: null as any } },
            id: { notIn: excludedRecipientIds },
            email: { not: sender.email },
          },
          select: { id: true, email: true },
          skip: randomIndex,
        });
        if (adminSeed) return adminSeed;
      }
    }

    // ─── 2. Count Active CRM Peers (excluding sender's own workspace) ─────────────────────────────
    const activeCRMCount = await prisma.warmupAccount.count({
      where: {
        warmupEnabled: true,
        isInternalSeed: false,
        deletedAt: null,
        id: { not: senderAccountId },
        email: { not: sender.email },
        workspaceId: { not: sender.workspaceId }, // Tenant scoping boundary
      },
    });

    const dynamicSeedProb = Math.max(0.10, 20 / (activeCRMCount + 20));
    const shouldRouteToMailgunSeed = Math.random() < dynamicSeedProb;

    if (!shouldRouteToMailgunSeed && activeCRMCount > 0) {
      // ─── 3. CRM Peer Matching (with 12-hour re-use cooldown) ─────────────────────
      const crmPeersCount = await prisma.warmupAccount.count({
        where: {
          warmupEnabled: true,
          isInternalSeed: false,
          deletedAt: null,
          id: { notIn: excludedRecipientIds },
          email: { not: sender.email },
          workspaceId: { not: sender.workspaceId }, // Tenant scoping boundary
        },
      });

      if (crmPeersCount > 0) {
        const randomIndex = Math.floor(Math.random() * crmPeersCount);
        const crmPeer = await prisma.warmupAccount.findFirst({
          where: {
            warmupEnabled: true,
            isInternalSeed: false,
            deletedAt: null,
            id: { notIn: excludedRecipientIds },
            email: { not: sender.email },
            workspaceId: { not: sender.workspaceId },
          },
          select: { id: true, email: true },
          skip: randomIndex,
        });

        if (crmPeer) {
          // Log intentional workspace exception matching
          await this.writeAuditLog(sender.workspaceId, sender.userId, 'warmup_cross_workspace_peer_match', 'success', {
            senderAccountId,
            peerAccountId: crmPeer.id,
            peerEmail: crmPeer.email,
          });
          return crmPeer;
        }
      }
    }

    // ─── 4. Fallback to Mailgun Seed Domain ────────────────────────────────────────
    const mailgunSeedsCount = await prisma.warmupAccount.count({
      where: {
        warmupEnabled: true,
        isInternalSeed: true,
        deletedAt: null,
        emailAccount: null,
        id: { not: senderAccountId },
        email: { not: sender.email },
      },
    });

    if (mailgunSeedsCount > 0) {
      const randomIndex = Math.floor(Math.random() * mailgunSeedsCount);
      const mailgunSeed = await prisma.warmupAccount.findFirst({
        where: {
          warmupEnabled: true,
          isInternalSeed: true,
          deletedAt: null,
          emailAccount: null,
          id: { not: senderAccountId },
          email: { not: sender.email },
        },
        select: { id: true, email: true },
        skip: randomIndex,
      });
      if (mailgunSeed) return mailgunSeed;
    }

    return null;
  }

  static async getRandomSeeder(crmAccountId: string) {
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const logsLast12Hours = await prisma.warmupDailyLog.findMany({
      where: {
        recipientAccountId: crmAccountId,
        sentAt: { gte: twelveHoursAgo },
      },
      select: { senderAccountId: true },
    });
    const excludedSenderIds = logsLast12Hours.map((l) => l.senderAccountId);
    excludedSenderIds.push(crmAccountId);

    const seedersCount = await prisma.warmupAccount.count({
      where: {
        warmupEnabled: true,
        isInternalSeed: true,
        deletedAt: null,
        id: { notIn: excludedSenderIds },
      },
    });

    if (seedersCount > 0) {
      const randomIndex = Math.floor(Math.random() * seedersCount);
      return prisma.warmupAccount.findFirst({
        where: {
          warmupEnabled: true,
          isInternalSeed: true,
          deletedAt: null,
          id: { notIn: excludedSenderIds },
        },
        select: { id: true, email: true },
        skip: randomIndex,
      });
    }
    return null;
  }

  static async getConnectedEmailAccountsByUserId(workspaceId: string, userId: string) {
    return prisma.userEmailAccount.findMany({
      where: {
        workspaceId,
        userId,
        status: 'connected',
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        provider: true,
        profilePic: true,
        healthScore: true,
      },
    });
  }

  static async getWarmupAccountsByIds(ids: string[]) {
    if (!ids || ids.length === 0) return [];
    return prisma.warmupAccount.findMany({
      where: {
        userEmailAccountId: { in: ids },
        deletedAt: null,
      },
      select: {
        id: true,
        warmupEnabled: true,
      },
    });
  }

  static async getWarmupDailyStats(warmupAccountIds: string[]) {
    if (!warmupAccountIds || warmupAccountIds.length === 0) {
      return { count: 0, replied: 0, spam: 0 };
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const logs = await prisma.warmupDailyLog.findMany({
      where: {
        senderAccountId: { in: warmupAccountIds },
        logDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
      },
      select: { status: true, isSpam: true },
    });

    const count = logs.length;
    const replied = logs.filter((l) => l.status === 'replied').length;
    const spam = logs.filter((l) => l.isSpam).length;

    return { count, replied, spam };
  }

  static async getWarmupLifetimeStats(warmupAccountIds: string[]) {
    if (!warmupAccountIds || warmupAccountIds.length === 0) {
      return { count: 0, replied: 0, spam: 0 };
    }

    const logs = await prisma.warmupDailyLog.findMany({
      where: {
        senderAccountId: { in: warmupAccountIds },
      },
      select: { status: true, isSpam: true },
    });

    const count = logs.length;
    const replied = logs.filter((l) => l.status === 'replied').length;
    const spam = logs.filter((l) => l.isSpam).length;

    return { count, replied, spam };
  }

  static async getWarmupActiveThreadsCount(warmupAccountIds: string[]) {
    if (!warmupAccountIds || warmupAccountIds.length === 0) return 0;
    return prisma.warmupThread.count({
      where: {
        status: 'pending_reply',
        OR: [
          { initiatorAccountId: { in: warmupAccountIds } },
          { responderAccountId: { in: warmupAccountIds } },
        ],
      },
    });
  }

  static async getWarmupAccountByEmailAccountId(emailAccountId: string) {
    return prisma.warmupAccount.findFirst({
      where: {
        userEmailAccountId: emailAccountId,
        deletedAt: null,
      },
    });
  }

  static async getTodayRepliedCount(warmupAccountId: string) {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    return prisma.warmupDailyLog.count({
      where: {
        senderAccountId: warmupAccountId,
        logDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
        status: 'replied',
      },
    });
  }

  static async getWarmupLifetimeLogStats(warmupAccountId: string) {
    const logs = await prisma.warmupDailyLog.findMany({
      where: { senderAccountId: warmupAccountId },
      select: { status: true, isSpam: true },
    });

    const count = logs.length;
    const replied = logs.filter((l) => l.status === 'replied').length;
    const spam = logs.filter((l) => l.isSpam).length;

    return { count, replied, spam };
  }

  static async getWarmupAccountHistoricalStats(warmupAccountId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const logs = await prisma.warmupDailyLog.findMany({
      where: {
        senderAccountId: warmupAccountId,
        logDate: { gte: startDate },
      },
      select: {
        status: true,
        isSpam: true,
        landingCategory: true,
        logDate: true,
      },
      orderBy: { logDate: 'asc' },
    });

    // Group logs by date
    const groups: { [key: string]: any } = {};
    for (const log of logs) {
      const dateStr = log.logDate.toISOString().split('T')[0];
      if (!groups[dateStr]) {
        groups[dateStr] = {
          log_date: log.logDate,
          sent: 0,
          replied: 0,
          spam: 0,
          promotions: 0,
          updates: 0,
          social: 0,
          forums: 0,
          other_categories: 0,
        };
      }

      if (log.status === 'sent' || log.status === 'replied' || log.status === 'moved_from_spam') {
        groups[dateStr].sent++;
      }
      if (log.status === 'replied') {
        groups[dateStr].replied++;
      }
      if (log.isSpam) {
        groups[dateStr].spam++;
      }

      if (log.landingCategory === 'promotions') groups[dateStr].promotions++;
      else if (log.landingCategory === 'updates') groups[dateStr].updates++;
      else if (log.landingCategory === 'social') groups[dateStr].social++;
      else if (log.landingCategory === 'forums') groups[dateStr].forums++;
      else if (log.landingCategory) groups[dateStr].other_categories++;
    }

    return Object.values(groups);
  }

  static async getRecentWarmupThreadsForAccount(warmupAccountId: string, limit: number = 10) {
    const threads = await prisma.warmupThread.findMany({
      where: {
        OR: [
          { initiatorAccountId: warmupAccountId },
          { responderAccountId: warmupAccountId },
        ],
      },
      include: {
        initiatorAccount: { select: { id: true, email: true, isInternalSeed: true } },
        responderAccount: { select: { id: true, email: true, isInternalSeed: true } },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: limit,
    });

    return threads.map((t) => {
      const isPeerInitiator = t.initiatorAccountId !== warmupAccountId;
      const peer = isPeerInitiator ? t.initiatorAccount : t.responderAccount;
      return {
        id: t.id,
        trackingId: t.trackingId,
        status: t.status,
        replyCount: t.replyCount,
        maxReplies: t.maxReplies,
        lastMessageAt: t.lastMessageAt,
        created_at: t.createdAt,
        peer_email: peer.email,
        is_internal_seed: peer.isInternalSeed,
      };
    });
  }

  static async getRecentWarmupActivities(warmupAccountId: string, limit: number = 10) {
    const logs = await prisma.warmupDailyLog.findMany({
      where: {
        OR: [
          { senderAccountId: warmupAccountId },
          { recipientAccountId: warmupAccountId },
        ],
      },
      include: {
        recipientAccount: {
          select: {
            email: true,
            isInternalSeed: true,
            emailAccount: { select: { provider: true } },
          },
        },
      },
      orderBy: { sentAt: 'desc' },
      take: limit,
    });

    return logs.map((l) => ({
      id: l.id,
      status: l.status,
      sent_at: l.sentAt,
      created_at: l.createdAt,
      log_date: l.logDate,
      peer_email: l.recipientAccount.email,
      peer_provider: l.recipientAccount.emailAccount?.provider || null,
      is_internal_seed: l.recipientAccount.isInternalSeed,
    }));
  }

  static async getWarmupProviderBreakdown(warmupAccountId: string) {
    const logs = await prisma.warmupDailyLog.findMany({
      where: { senderAccountId: warmupAccountId },
      include: {
        recipientAccount: {
          include: { emailAccount: { select: { provider: true } } },
        },
      },
    });

    const groups: { [key: string]: { provider: string; count: number; spam: number; replied: number } } = {};
    for (const log of logs) {
      const provider = log.recipientAccount.emailAccount?.provider || 'mailgun';
      if (!groups[provider]) {
        groups[provider] = { provider, count: 0, spam: 0, replied: 0 };
      }
      groups[provider].count++;
      if (log.isSpam) groups[provider].spam++;
      if (log.status === 'replied') groups[provider].replied++;
    }

    return Object.values(groups);
  }

  static async insertWarmupAccount(
    workspaceId: string,
    userId: string,
    data: {
      userEmailAccountId?: string | null;
      email: string;
      displayName?: string | null;
      warmupEnabled?: boolean;
      initialTarget?: number;
      rampUpIncrement?: number;
      maxDailyLimit?: number;
      mailgunDomain?: string | null;
      mailgunApiKey?: string | null;
    }
  ) {
    // Encrypt Mailgun API Key if provided
    let mailgunApiKeyEncrypted = null;
    if (data.mailgunApiKey) {
      mailgunApiKeyEncrypted = encrypt(data.mailgunApiKey, ACTIVE_KEY_ID);
    }

    const created = await prisma.warmupAccount.create({
      data: {
        workspaceId,
        userId,
        userEmailAccountId: data.userEmailAccountId,
        email: data.email,
        displayName: data.displayName,
        warmupEnabled: data.warmupEnabled || false,
        initialTarget: data.initialTarget ?? 2,
        rampUpIncrement: data.rampUpIncrement ?? 2,
        maxDailyLimit: data.maxDailyLimit ?? 40,
        mailgunDomain: data.mailgunDomain,
        mailgunApiKeyEncrypted,
        encryptionKeyId: ACTIVE_KEY_ID,
        warmupStartedAt: data.warmupEnabled ? new Date() : null,
      },
    });

    await this.writeAuditLog(workspaceId, userId, 'warmup_account_created', 'success', {
      warmupAccountId: created.id,
      email: created.email,
      warmupEnabled: created.warmupEnabled,
    });

    return created;
  }

  static async updateWarmupAccount(
    workspaceId: string,
    userId: string,
    id: string,
    updates: {
      warmupEnabled?: boolean;
      initialTarget?: number;
      rampUpIncrement?: number;
      maxDailyLimit?: number;
      mailgunDomain?: string | null;
      mailgunApiKey?: string | null;
      warmupPausedUntil?: Date | null;
      deletedAt?: Date | null;
      deletedReason?: string | null;
    }
  ) {
    const data: any = { ...updates };
    delete data.mailgunApiKey;

    if (updates.mailgunApiKey) {
      data.mailgunApiKeyEncrypted = encrypt(updates.mailgunApiKey, ACTIVE_KEY_ID);
      data.encryptionKeyId = ACTIVE_KEY_ID;
    }

    if (updates.warmupEnabled !== undefined) {
      data.warmupStartedAt = updates.warmupEnabled ? new Date() : null;
    }

    const updated = await prisma.warmupAccount.update({
      where: { id },
      data,
    });

    await this.writeAuditLog(workspaceId, userId, 'warmup_account_updated', 'success', {
      warmupAccountId: updated.id,
      email: updated.email,
      updates: {
        warmupEnabled: updates.warmupEnabled,
        deleted: !!updates.deletedAt,
      },
    });

    return updated;
  }

  static async updateUserEmailAccountAutoWarmup(workspaceId: string, userId: string, emailAccountId: string, autoWarmup: boolean) {
    const updated = await prisma.userEmailAccount.update({
      where: { id: emailAccountId },
      data: { autoWarmup },
    });

    await this.writeAuditLog(workspaceId, userId, 'email_account_autowarmup_toggled', 'success', {
      emailAccountId,
      autoWarmup,
    });

    return updated;
  }

  static async updateWarmupAccountByEmailAccountId(workspaceId: string, userId: string, emailAccountId: string, updates: any) {
    const account = await prisma.warmupAccount.findFirst({
      where: { userEmailAccountId: emailAccountId, deletedAt: null },
    });

    if (!account) return null;

    return this.updateWarmupAccount(workspaceId, userId, account.id, updates);
  }

  static async getWarmupAccountByEmail(email: string) {
    return prisma.warmupAccount.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, userEmailAccountId: true, isInternalSeed: true },
    });
  }

  static async getLatestThreadBetween(senderEmail: string, recipientEmail: string) {
    return prisma.warmupThread.findFirst({
      where: {
        OR: [
          {
            initiatorAccount: { email: senderEmail },
            responderAccount: { email: recipientEmail },
          },
          {
            initiatorAccount: { email: recipientEmail },
            responderAccount: { email: senderEmail },
          },
        ],
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  static async getPendingIncomingThreadsForAccount(accountId: string) {
    // Finds threads where this account needs to reply.
    // A thread needs a reply from accountId if:
    // - accountId is the initiator AND the last action was from the responder (replyCount is odd)
    // - OR accountId is the responder AND the last action was from the initiator (replyCount is even)
    // AND thread status is 'pending_reply'
    const threads = await prisma.warmupThread.findMany({
      where: {
        status: 'pending_reply',
        OR: [
          { initiatorAccountId: accountId },
          { responderAccountId: accountId },
        ],
      },
      include: {
        initiatorAccount: { select: { email: true } },
        responderAccount: { select: { email: true } },
      },
    });

    const pending = [];
    for (const t of threads) {
      const isInitiator = t.initiatorAccountId === accountId;
      const isOdd = t.replyCount % 2 === 1;
      const isEven = t.replyCount % 2 === 0;

      if ((isInitiator && isOdd) || (!isInitiator && isEven)) {
        const peer = isInitiator ? t.responderAccount : t.initiatorAccount;
        pending.push({
          id: t.id,
          trackingId: t.trackingId,
          reply_count: t.replyCount,
          max_replies: t.maxReplies,
          initiator_email: t.initiatorAccount.email,
          responder_email: t.responderAccount.email,
          peer_account_id: isInitiator ? t.responderAccountId : t.initiatorAccountId,
          peer_email: peer.email,
        });
      }
    }

    return pending;
  }

  static async getLastLogForThread(threadId: string) {
    return prisma.warmupDailyLog.findFirst({
      where: { warmupThreadId: threadId },
      orderBy: { sentAt: 'desc' },
      select: { mailgunMessageId: true },
    });
  }

  static async updateDailyLogToSpamRecovery(threadId: string) {
    const res = await prisma.warmupDailyLog.updateMany({
      where: {
        warmupThreadId: threadId,
        isSpam: false,
      },
      data: {
        isSpam: true,
        status: 'moved_from_spam', // transitions status as appropriate
      },
    });
    return res.count;
  }

  static async getAccountsForWarmup() {
    return prisma.userEmailAccount.findMany({
      where: {
        autoWarmup: true,
        isActive: true,
        status: 'connected',
      },
    });
  }

  static async getDefaultScheduleByUserId(userId: string) {
    return prisma.campaignSchedule.findFirst({
      where: {
        userId,
        isDefault: true,
      },
      select: {
        timezone: true,
        workingDays: true,
        startTime: true,
        endTime: true,
      },
    });
  }

  static async getRecentWarmupLogs(senderAccountId: string, limit: number = 30) {
    return prisma.warmupDailyLog.findMany({
      where: { senderAccountId },
      select: { status: true, isSpam: true },
      orderBy: { sentAt: 'desc' },
      take: limit,
    });
  }

  static async pauseWarmupForAccount(workspaceId: string, userId: string, accountId: string, days: number = 3) {
    const pauseUntil = new Date();
    pauseUntil.setDate(pauseUntil.getDate() + days);

    const updated = await prisma.warmupAccount.update({
      where: { id: accountId },
      data: { warmupPausedUntil: pauseUntil },
    });

    await this.writeAuditLog(workspaceId, userId, 'warmup_paused', 'success', {
      warmupAccountId: accountId,
      days,
      pauseUntil,
    });

    return updated;
  }

  static async deleteOldWarmupLogs(days: number = 90, workspaceId?: string) {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - days);

    const whereScopeLogs: any = { sentAt: { lt: thresholdDate } };
    const whereScopeThreads: any = { lastMessageAt: { lt: thresholdDate } };

    if (workspaceId) {
      whereScopeLogs.workspaceId = workspaceId;
      whereScopeThreads.workspaceId = workspaceId;
    }

    const deletedLogs = await prisma.warmupDailyLog.deleteMany({ where: whereScopeLogs });
    const deletedThreads = await prisma.warmupThread.deleteMany({ where: whereScopeThreads });

    return {
      deletedLogs: deletedLogs.count,
      deletedThreads: deletedThreads.count,
    };
  }

  static async getWarmupAccountOwnerInfo(warmupAccountId: string) {
    const account = await prisma.warmupAccount.findUnique({
      where: { id: warmupAccountId },
      select: {
        userEmailAccountId: true,
        emailAccount: { select: { userId: true } },
      },
    });
    if (!account) return null;
    return {
      user_email_account_id: account.userEmailAccountId,
      user_id: account.emailAccount?.userId || null,
    };
  }

  static async getThreadIdByMessageId(messageId: string) {
    const fullMsgId = `<${messageId.replace(/[<>]/g, '')}>`;
    const plainMsgId = messageId.replace(/[<>]/g, '');

    const log = await prisma.warmupDailyLog.findFirst({
      where: {
        OR: [
          { mailgunMessageId: fullMsgId },
          { mailgunMessageId: plainMsgId },
        ],
      },
      select: { warmupThreadId: true },
    });

    return log?.warmupThreadId || null;
  }

  static async getAdminWarmupSeeders() {
    return prisma.warmupAccount.findMany({
      where: {
        isInternalSeed: true,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        warmupEnabled: true,
        userEmailAccountId: true,
        emailAccount: {
          select: {
            id: true,
            provider: true,
            displayName: true,
          },
        },
      },
    });
  }

  static async getEligibleEmailsForSeeders() {
    return prisma.userEmailAccount.findMany({
      where: {
        status: 'connected',
        warmupAccount: null,
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        provider: true,
      },
    });
  }

  static async toggleAdminWarmupSeeder(workspaceId: string, userId: string, userEmailAccountId: string, warmupEnabled?: boolean) {
    const emailAcc = await prisma.userEmailAccount.findUnique({
      where: { id: userEmailAccountId },
      select: { email: true, displayName: true },
    });

    if (!emailAcc) {
      throw new Error('Email account not found');
    }

    const warmupAcc = await prisma.warmupAccount.findFirst({
      where: { userEmailAccountId },
    });

    const isEnabled = warmupEnabled !== undefined ? warmupEnabled : true;

    if (warmupAcc) {
      await prisma.warmupAccount.update({
        where: { id: warmupAcc.id },
        data: {
          isInternalSeed: true,
          deletedAt: null,
          warmupEnabled: isEnabled,
          warmupStartedAt: isEnabled ? new Date() : null,
        },
      });
    } else {
      await prisma.warmupAccount.create({
        data: {
          workspaceId,
          userId,
          userEmailAccountId,
          email: emailAcc.email || '',
          displayName: emailAcc.displayName || emailAcc.email,
          isInternalSeed: true,
          warmupEnabled: isEnabled,
          initialTarget: 4,
          maxDailyLimit: 40,
          rampUpIncrement: 5,
          warmupStartedAt: isEnabled ? new Date() : null,
          encryptionKeyId: ACTIVE_KEY_ID,
        },
      });
    }

    await prisma.userEmailAccount.update({
      where: { id: userEmailAccountId },
      data: { autoWarmup: isEnabled },
    });

    await this.writeAuditLog(workspaceId, userId, 'admin_seeder_toggled', 'success', {
      userEmailAccountId,
      warmupEnabled: isEnabled,
    });
  }

  static async deleteAdminWarmupSeeder(workspaceId: string, userId: string, id: string) {
    const account = await prisma.warmupAccount.findUnique({
      where: { id },
      select: { userEmailAccountId: true },
    });

    if (!account) {
      throw new Error('Warmup account not found');
    }

    await prisma.warmupAccount.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        warmupEnabled: false,
        isInternalSeed: false,
      },
    });

    if (account.userEmailAccountId) {
      await prisma.userEmailAccount.update({
        where: { id: account.userEmailAccountId },
        data: { autoWarmup: false },
      });
    }

    await this.writeAuditLog(workspaceId, userId, 'admin_seeder_deleted', 'success', {
      warmupAccountId: id,
    });
  }

  static async updateDailyLogCategory(threadId: string, category: string) {
    const res = await prisma.warmupDailyLog.updateMany({
      where: {
        warmupThreadId: threadId,
        landingCategory: null,
      },
      data: {
        landingCategory: category,
      },
    });
    return res.count;
  }

  static async getWarmupCategoryStats(warmupAccountIds: string[]) {
    if (!warmupAccountIds || warmupAccountIds.length === 0) return [];

    const stats = await prisma.warmupDailyLog.groupBy({
      by: ['landingCategory'],
      where: {
        recipientAccountId: { in: warmupAccountIds },
        landingCategory: { not: null },
      },
      _count: {
        landingCategory: true,
      },
    });

    return stats.map((s) => ({
      landing_category: s.landingCategory,
      count: s._count.landingCategory,
    }));
  }

  static async getWarmupAccountCategoryStats(warmupAccountId: string) {
    const stats = await prisma.warmupDailyLog.groupBy({
      by: ['landingCategory'],
      where: {
        recipientAccountId: warmupAccountId,
        landingCategory: { not: null },
      },
      _count: {
        landingCategory: true,
      },
    });

    return stats.map((s) => ({
      landing_category: s.landingCategory,
      count: s._count.landingCategory,
    }));
  }

  static async getWarmupReceivedLifetimeStats(warmupAccountIds: string[]) {
    if (!warmupAccountIds || warmupAccountIds.length === 0) return [{ count: 0 }];

    const count = await prisma.warmupDailyLog.count({
      where: {
        recipientAccountId: { in: warmupAccountIds },
        status: { not: 'queued' },
      },
    });

    return [{ count }];
  }

  static async getWarmupAccountReceivedLifetimeStats(warmupAccountId: string) {
    const count = await prisma.warmupDailyLog.count({
      where: {
        recipientAccountId: warmupAccountId,
        status: { not: 'queued' },
      },
    });

    return { count };
  }
}
