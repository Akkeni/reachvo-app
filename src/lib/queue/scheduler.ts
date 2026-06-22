import { cronDispatcherQueue } from './queues';
import { getWorkerLogger } from '@/lib/utils/worker-logger';

const log = getWorkerLogger('scheduler');

export async function setupSchedules() {
  log.info('Setting up scheduled jobs...');

  // Clean up all existing repeatable jobs first to avoid duplicate schedules from old cron patterns
  const repeatableJobs = await cronDispatcherQueue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    await cronDispatcherQueue.removeRepeatableByKey(job.key);
  }
  log.info(`Cleared ${repeatableJobs.length} old repeatable jobs.`);

  // ── Daily: refresh posts for all active monitored creators ─────────────────
  await cronDispatcherQueue.add(
    'dispatch-daily-ingestion',
    {},
    {
      repeat: {
        pattern: '0 0 * * *', // Every day at midnight UTC
      },
      jobId: 'daily-ingestion-dispatcher', // Stable ID prevents duplicate repeatable jobs
    }
  );
  log.info("Scheduled: 'dispatch-daily-ingestion' (Every 24 hours @ midnight UTC)");

  // ── Periodic: mine viral post interactions → populate CreatorCandidate ─────
  // Default: every 30 minutes. Override via CANDIDATE_DISCOVERY_CRON env var
  // (standard 5-field cron syntax, e.g. "*/10 * * * *" for every 10 minutes).
  const candidateCronPattern = process.env.CANDIDATE_DISCOVERY_CRON ?? '*/30 * * * *';
  await cronDispatcherQueue.add(
    'dispatch-candidate-discovery',
    {},
    {
      repeat: {
        pattern: candidateCronPattern,
      },
      jobId: 'candidate-discovery-dispatcher', // Stable ID prevents duplicate repeatable jobs
    }
  );
  log.info(`Scheduled: 'dispatch-candidate-discovery' (Pattern: "${candidateCronPattern}")`);
}
