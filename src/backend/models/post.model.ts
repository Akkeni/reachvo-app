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

  /**
   * Fetches a random sample of high-performing posts for the workspace.
   *
   * Why random sampling instead of a fixed top-N?
   * A static top-100 list produces identical clusters on every call, making
   * generated hooks repetitive. Instead we pull a larger candidate pool
   * (3× the requested limit, sorted by outlierScore DESC) and then
   * randomly sample `limit` posts from that pool. This ensures each
   * request sees a different mix of high-quality posts while still
   * biasing toward the best-performing content.
   */
  static async getTopScoringPosts(
    workspaceId: string,
    limit: number = 100
  ) {
    const poolMultiplier = 3;
    const pool = await prisma.creatorPost.findMany({
      where: {
        workspaceId,
        outlierScore: { gt: 0 },
        postText: { not: '' },
      },
      orderBy: {
        outlierScore: 'desc',
      },
      take: limit * poolMultiplier,
      select: {
        id: true,
        postText: true,
        outlierScore: true,
      },
    });

    // If the pool is already at or below the limit, return as-is
    if (pool.length <= limit) {
      return pool;
    }

    // Fisher-Yates shuffle on the pool, then take the first `limit` items
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled.slice(0, limit);
  }
}
