import { prisma } from '@/lib/prisma';

export interface CreateAuthAuditLogParams {
  userId?: string | null;
  workspaceId?: string | null;
  event: string;
  provider: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  status: 'success' | 'failed';
  failureReason?: string | null;
}

export class AuthAuditLogModel {
  static create(params: CreateAuthAuditLogParams) {
    return prisma.authAuditLog.create({
      data: {
        userId: params.userId ?? null,
        workspaceId: params.workspaceId ?? null,
        event: params.event,
        provider: params.provider,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
        status: params.status,
        failureReason: params.failureReason ?? null,
      },
    });
  }
}
