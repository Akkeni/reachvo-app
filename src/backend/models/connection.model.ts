import { prisma } from '@/lib/prisma';
import { ACTIVE_KEY_ID } from '@/lib/utils/crypto';

export class ConnectionModel {
  static async findLinkedIn(id: string, workspaceId: string) {
    return prisma.userLinkedInAccount.findFirst({
      where: { id, workspaceId },
    });
  }

  static async findLinkedInByUnipileId(unipileAccountId: string, workspaceId: string) {
    return prisma.userLinkedInAccount.findUnique({
      where: { workspaceId_unipileAccountId: { workspaceId, unipileAccountId } },
    });
  }

  static async upsertLinkedIn(params: {
    workspaceId: string;
    userId: string;
    unipileAccountId: string;
    encryptedLiAt: string;
    encryptedJsessionid: string;
    encryptedLiA: string | null;
    fullName: string;
    profilePictureUrl: string | null;
    linkedinId: string | null;
    userAgent: string;
    proxyUrl?: string;
  }) {
    return prisma.userLinkedInAccount.upsert({
      where: {
        workspaceId_unipileAccountId: {
          workspaceId: params.workspaceId,
          unipileAccountId: params.unipileAccountId,
        },
      },
      update: {
        liAt: params.encryptedLiAt,
        jsessionid: params.encryptedJsessionid,
        liA: params.encryptedLiA,
        fullName: params.fullName,
        profilePictureUrl: params.profilePictureUrl,
        linkedinId: params.linkedinId,
        userAgent: params.userAgent,
        proxyUrl: params.proxyUrl,
        status: 'connected',
        encryptionKeyId: ACTIVE_KEY_ID,
      },
      create: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        unipileAccountId: params.unipileAccountId,
        liAt: params.encryptedLiAt,
        jsessionid: params.encryptedJsessionid,
        liA: params.encryptedLiA,
        fullName: params.fullName,
        profilePictureUrl: params.profilePictureUrl,
        linkedinId: params.linkedinId,
        userAgent: params.userAgent,
        proxyUrl: params.proxyUrl,
        status: 'connected',
        encryptionKeyId: ACTIVE_KEY_ID,
      },
    });
  }

  static async deleteLinkedIn(id: string) {
    return prisma.userLinkedInAccount.delete({
      where: { id },
    });
  }

  static async findEmail(id: string, workspaceId: string) {
    return prisma.userEmailAccount.findFirst({
      where: { id, workspaceId },
    });
  }

  static async findEmailByAddress(email: string, workspaceId: string) {
    return prisma.userEmailAccount.findUnique({
      where: { workspaceId_email: { workspaceId, email } },
    });
  }

  static async upsertEmail(params: {
    workspaceId: string;
    userId: string;
    email: string;
    displayName?: string;
    provider: string;
    senderName?: string;
    encryptedAccessToken: string | null;
    encryptedRefreshToken: string | null;
    expiresAt: Date | null;
    smtpHost?: string;
    smtpPort?: number;
    smtpSsl?: boolean;
    smtpLogin?: string;
    encryptedSmtpPassword?: string | null;
    imapHost?: string;
    imapPort?: number;
    imapSsl?: boolean;
    imapLogin?: string;
    encryptedImapPassword?: string | null;
  }) {
    return prisma.userEmailAccount.upsert({
      where: {
        workspaceId_email: {
          workspaceId: params.workspaceId,
          email: params.email,
        },
      },
      update: {
        displayName: params.displayName,
        provider: params.provider,
        senderName: params.senderName,
        accessToken: params.encryptedAccessToken,
        refreshToken: params.encryptedRefreshToken,
        expiresAt: params.expiresAt,
        smtpHost: params.smtpHost,
        smtpPort: params.smtpPort,
        smtpSsl: params.smtpSsl ?? false,
        smtpLogin: params.smtpLogin,
        smtpPassword: params.encryptedSmtpPassword,
        imapHost: params.imapHost,
        imapPort: params.imapPort,
        imapSsl: params.imapSsl ?? false,
        imapLogin: params.imapLogin,
        imapPassword: params.encryptedImapPassword,
        status: 'connected',
        encryptionKeyId: ACTIVE_KEY_ID,
      },
      create: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        email: params.email,
        displayName: params.displayName,
        provider: params.provider,
        senderName: params.senderName,
        accessToken: params.encryptedAccessToken,
        refreshToken: params.encryptedRefreshToken,
        expiresAt: params.expiresAt,
        smtpHost: params.smtpHost,
        smtpPort: params.smtpPort,
        smtpSsl: params.smtpSsl ?? false,
        smtpLogin: params.smtpLogin,
        smtpPassword: params.encryptedSmtpPassword,
        imapHost: params.imapHost,
        imapPort: params.imapPort,
        imapSsl: params.imapSsl ?? false,
        imapLogin: params.imapLogin,
        imapPassword: params.encryptedImapPassword,
        status: 'connected',
        encryptionKeyId: ACTIVE_KEY_ID,
      },
    });
  }

  static async deleteEmail(id: string) {
    return prisma.userEmailAccount.delete({
      where: { id },
    });
  }

  static async getLinkedInAccounts(workspaceId: string, userId: string) {
    return prisma.userLinkedInAccount.findMany({
      where: { workspaceId, userId }
    });
  }

  static async getEmailAccounts(workspaceId: string, userId: string) {
    return prisma.userEmailAccount.findMany({
      where: { workspaceId, userId }
    });
  }

  static async updateLinkedInSettings(
    unipileAccountId: string,
    workspaceId: string,
    userId: string,
    data: Record<string, unknown>
  ) {
    return prisma.userLinkedInAccount.updateMany({
      where: { unipileAccountId, workspaceId, userId },
      data
    });
  }

  static async updateEmailSettings(
    id: string,
    workspaceId: string,
    userId: string,
    data: Record<string, unknown>
  ) {
    return prisma.userEmailAccount.updateMany({
      where: { id, workspaceId, userId },
      data
    });
  }

  static async getConnectedLinkedInAccount(workspaceId: string, userId: string) {
    return prisma.userLinkedInAccount.findFirst({
      where: { workspaceId, userId, status: 'connected' }
    });
  }
}
