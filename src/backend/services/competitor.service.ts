import { CompetitorModel } from '@/backend/models/competitor.model';
import { WorkspaceModel } from '@/backend/models/workspace.model';
import { prisma } from '@/lib/prisma';
import { competitorIngestionQueue } from '@/lib/queue/queues';
import { Prisma } from '@prisma/client';

const LINKEDIN_PROFILE_RE = /^https?:\/\/(?:[a-z0-9\-]+\.)?linkedin\.com\/in\/[^/?#\s]+\/?(?:[?#].*)?$/i;

export class CompetitorService {
  static async trackCompetitors(params: {
    workspaceId: string;
    competitors: { linkedinUrl: string; name: string }[];
  }) {
    const { workspaceId, competitors } = params;
    let tracked = 0;
    let duplicatesSkipped = 0;
    let invalidUrls = 0;

    await WorkspaceModel.ensureExists(workspaceId);

    for (const competitor of competitors) {
      const url = competitor.linkedinUrl.trim();
      if (!LINKEDIN_PROFILE_RE.test(url)) {
        invalidUrls++;
        continue;
      }

      try {
        const dbCompetitor = await CompetitorModel.upsertCompetitor({
          workspaceId,
          linkedinUrl: url,
          name: competitor.name,
        });

        // Trigger immediate BullMQ competitor ingestion job
        await competitorIngestionQueue.add('ingest-competitor-posts', {
          workspaceId,
          competitorId: dbCompetitor.id,
        });

        tracked++;
      } catch (err: unknown) {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          duplicatesSkipped++;
        } else {
          throw err;
        }
      }
    }

    return { tracked, duplicatesSkipped, invalidUrls };
  }

  static async listCompetitors(workspaceId: string) {
    return prisma.trackedCompetitor.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getCompetitorPosts(workspaceId: string, limit: number = 50) {
    return prisma.competitorPost.findMany({
      where: { workspaceId },
      orderBy: { outlierScore: 'desc' },
      take: limit,
      include: {
        trackedCompetitor: {
          select: {
            name: true,
            avatarUrl: true,
            followersCount: true,
          },
        },
      },
    });
  }
}
