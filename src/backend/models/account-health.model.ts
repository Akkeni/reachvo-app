import { prisma } from '@/lib/prisma';

export class AccountHealthModel {
  static async getEmailAccountHealth(accountId: string) {
    return prisma.userEmailAccount.findUnique({
      where: { id: accountId },
      select: { healthScore: true, healthStatus: true, reputationDegraded: true, workspaceId: true },
    });
  }

  static async updateEmailAccountHealth(accountId: string, data: {
    healthScore: number;
    healthStatus: string;
    reputationDegraded?: boolean;
    lastWarningAt?: Date;
  }) {
    return prisma.userEmailAccount.update({
      where: { id: accountId },
      data,
    });
  }

  static async getLinkedInAccountHealth(accountId: string) {
    return prisma.userLinkedInAccount.findUnique({
      where: { id: accountId },
      select: { healthScore: true, healthStatus: true, workspaceId: true },
    });
  }

  static async getLinkedInAccountByUnipileId(unipileAccountId: string) {
    return prisma.userLinkedInAccount.findUnique({
      where: { unipileAccountId },
      select: { id: true },
    });
  }

  static async updateLinkedInAccountHealth(accountId: string, data: {
    healthScore: number;
    healthStatus: string;
    lastWarningAt?: Date;
  }) {
    return prisma.userLinkedInAccount.update({
      where: { id: accountId },
      data,
    });
  }

  static async getEmailAccountDnsInfo(accountId: string) {
    return prisma.userEmailAccount.findUnique({
      where: { id: accountId },
      select: { healthScore: true, healthStatus: true },
    });
  }
}
