import { prisma } from '@/lib/prisma';

export class PostModel {
  static async getPostsByIdsAndWorkspace(ids: string[], workspaceId: string) {
    return prisma.creatorPost.findMany({
      where: {
        id: { in: ids },
        workspaceId,
      },
    });
  }
}
