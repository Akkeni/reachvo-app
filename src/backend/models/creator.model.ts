import { prisma } from '@/lib/prisma';

export class CreatorModel {
  static async upsertCreator(params: {
    workspaceId: string;
    linkedinUrl: string;
    name: string;
    tier: string;
    category?: string;
  }) {
    const { workspaceId, linkedinUrl, name, tier, category } = params;
    return prisma.monitoredCreator.upsert({
      where: {
        workspaceId_linkedinUrl: {
          workspaceId,
          linkedinUrl,
        },
      },
      update: {},
      create: {
        workspaceId,
        linkedinUrl,
        name,
        tier,
        category: category || 'general',
      },
    });
  }

  static async getMonitoredCreator(workspaceId: string, linkedinUrl: string) {
    return prisma.monitoredCreator.findFirst({
      where: {
        workspaceId,
        linkedinUrl: {
          equals: linkedinUrl,
          mode: 'insensitive',
        },
      },
    });
  }
}

