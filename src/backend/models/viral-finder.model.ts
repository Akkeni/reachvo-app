import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export class ViralFinderModel {
  static async getCachedResult(workspaceId: string, linkedinUrl: string) {
    return prisma.viralFinderResult.findFirst({
      where: {
        workspaceId,
        linkedinUrl,
        expiresAt: { gt: new Date() },
      },
    });
  }

  static async upsertCachedResult(params: {
    workspaceId: string;
    linkedinUrl: string;
    resultPayload: Prisma.InputJsonObject;
    expiresAt: Date;
  }) {
    const { workspaceId, linkedinUrl, resultPayload, expiresAt } = params;
    return prisma.viralFinderResult.upsert({
      where: {
        workspaceId_linkedinUrl: {
          workspaceId,
          linkedinUrl,
        },
      },
      update: {
        resultPayload,
        expiresAt,
      },
      create: {
        workspaceId,
        linkedinUrl,
        resultPayload,
        expiresAt,
      },
    });
  }
}
