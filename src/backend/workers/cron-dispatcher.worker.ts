import { Worker, Job } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { prisma } from '@/lib/prisma';
import { postIngestionQueue } from '@/lib/queue/queues';

/**
 * The Cron Dispatcher Worker runs periodically (e.g., every 24 hours).
 * It queries all active MonitoredCreators and enqueues them for background
 * post ingestion. This ensures we always have fresh posts for the AI generators
 * without overwhelming Unipile or LinkedIn API limits.
 */
export const processCronDispatcherJob = async (job: Job) => {
  try {
    console.log(`[cron-dispatcher] Running scheduled ingestion dispatch (Job ID: ${job.id})`);

    // Data Retention Cleanup
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    try {
      console.log('[cron-dispatcher] Starting data retention cleanup...');
      const deletedResults = await prisma.viralFinderResult.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
      const deletedIngestionLogs = await prisma.ingestionAuditLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } },
      });
      const deletedAiLogs = await prisma.aiAuditLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } },
      });
      console.log(
        `[cron-dispatcher] Cleanup complete. Deleted ${deletedResults.count} expired results, ${deletedIngestionLogs.count} ingestion logs, ${deletedAiLogs.count} AI audit logs.`
      );
    } catch (cleanupError) {
      console.error('[cron-dispatcher] Cleanup task failed:', cleanupError);
    }

    // Fetch all active monitored creators across all workspaces
    const activeCreators = await prisma.monitoredCreator.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        workspaceId: true,
      },
    });

    if (activeCreators.length === 0) {
      console.log('[cron-dispatcher] No active creators found to update.');
      return { dispatched: 0 };
    }

    // Add them to the ingestion queue
    // The ingestion worker handles rate limits (10 per minute) gracefully.
    const jobs = activeCreators.map((creator) => ({
      name: 'ingest-creator-posts-cron',
      data: {
        workspaceId: creator.workspaceId,
        creatorId: creator.id,
      },
    }));

    // Add jobs in batches using addBulk
    await postIngestionQueue.addBulk(jobs);

    console.log(`[cron-dispatcher] Successfully dispatched ${jobs.length} creators to the ingestion queue.`);
    
    return { dispatched: jobs.length };
  } catch (error: unknown) {
    console.error(`[cron-dispatcher] Failed to dispatch ingestion jobs:`, error);
    throw error;
  }
};

export const cronDispatcherWorker = new Worker(
  'cron-dispatcher',
  processCronDispatcherJob,
  {
    connection: createDedicatedRedisConnection() as any,
    concurrency: 1,
  }
);
