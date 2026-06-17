import { CreatorModel } from '@/backend/models/creator.model';
import { WorkspaceModel } from '@/backend/models/workspace.model';
import { Prisma } from '@prisma/client';
import { postIngestionQueue } from '@/lib/queue/queues';

export class CreatorService {
  static async seedCreators(params: {
    workspaceId: string;
    creators: { linkedinUrl: string; name: string; category?: string }[];
  }) {
    const { workspaceId, creators } = params;
    let seeded = 0;
    let duplicatesSkipped = 0;

    // Ensure workspace exists to satisfy the FK constraint before inserting any scoped records
    await WorkspaceModel.ensureExists(workspaceId);

    for (const [index, creator] of creators.entries()) {
      const tier = index < 100 ? 'top' : 'standard';

      try {
        const dbCreator = await CreatorModel.upsertCreator({
          workspaceId,
          linkedinUrl: creator.linkedinUrl,
          name: creator.name,
          category: creator.category,
          tier,
        });

        // Trigger BullMQ ingestion job
        await postIngestionQueue.add('ingest-creator-posts', {
          workspaceId,
          creatorId: dbCreator.id,
        });

        seeded++;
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

    return { seeded, duplicatesSkipped };
  }
}

