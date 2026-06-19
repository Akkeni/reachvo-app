import { prisma } from '@/lib/prisma';

export class CompetitorModel {
  static async upsertCompetitor(params: {
    workspaceId: string;
    linkedinUrl: string;
    name: string;
  }) {
    const { workspaceId, linkedinUrl, name } = params;
    return prisma.trackedCompetitor.upsert({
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
      },
    });
  }

  static async getTrackedCompetitor(workspaceId: string, linkedinUrl: string) {
    return prisma.trackedCompetitor.findFirst({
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
