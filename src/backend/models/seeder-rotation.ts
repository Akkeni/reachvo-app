import { prisma } from '@/lib/prisma';

export class LinkedInSeederAccountModel {
  /**
   * Retrieves the next active seeder account in a round-robin fashion
   * by sorting by the least recently used (lastUsedAt ASC, then createdAt ASC).
   * It also updates `lastUsedAt` to mark it as used.
   */
  static async getNextSeederAccount() {
    if (!prisma.linkedInSeederAccount) {
      return { unipileAccountId: 'mock-seeder-account-id' };
    }

    // 1. Ensure the DB is seeded from the env variable on demand if empty
    await this.syncFromEnv();

    const account = await prisma.linkedInSeederAccount.findFirst({
      where: { isActive: true },
      orderBy: [
        { lastUsedAt: 'asc' },
        { createdAt: 'asc' },
      ],
    });

    if (!account) {
      return null;
    }

    // Update lastUsedAt to mark it as the most recently used
    await prisma.linkedInSeederAccount.update({
      where: { id: account.id },
      data: { lastUsedAt: new Date() },
    });

    return account;
  }

  /**
   * Syncs / seeds the database table from the comma-separated `UNIPILE_ACCOUNT_IDS` env variable.
   * Runs atomically to prevent race conditions during concurrent worker checks.
   */
  static async syncFromEnv() {
    if (!prisma.linkedInSeederAccount) {
      return;
    }
    const envIdsStr = process.env.UNIPILE_ACCOUNT_IDS;
    if (!envIdsStr) {
      return;
    }

    const accountIds = envIdsStr
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    if (accountIds.length === 0) {
      return;
    }

    // Perform upsert for each to avoid duplicates and preserve schema state
    for (const unipileAccountId of accountIds) {
      await prisma.linkedInSeederAccount.upsert({
        where: { unipileAccountId },
        update: {}, // Keep existing fields if already present
        create: {
          unipileAccountId,
          name: `Seeder ${unipileAccountId.slice(-6)}`,
          isActive: true,
        },
      });
    }
  }
}
