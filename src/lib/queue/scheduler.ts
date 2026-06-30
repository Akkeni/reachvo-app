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

  // ── Periodic: execute campaign steps (Default: every 5 minutes) ─────────────
  const campaignCronPattern = process.env.CAMPAIGN_PROCESSING_CRON ?? '*/5 * * * *';
  await cronDispatcherQueue.add(
    'dispatch-campaign-processing',
    {},
    {
      repeat: {
        pattern: campaignCronPattern,
      },
      jobId: 'campaign-processing-dispatcher',
    }
  );
  log.info(`Scheduled: 'dispatch-campaign-processing' (Pattern: "${campaignCronPattern}")`);

  // ── Periodic: sync LinkedIn accounts health status (Default: every 1 hour) ───
  const healthCronPattern = process.env.LINKEDIN_HEALTH_SYNC_CRON ?? '0 * * * *';
  await cronDispatcherQueue.add(
    'dispatch-linkedin-health-sync',
    {},
    {
      repeat: {
        pattern: healthCronPattern,
      },
      jobId: 'linkedin-health-sync-dispatcher',
    }
  );
  log.info(`Scheduled: 'dispatch-linkedin-health-sync' (Pattern: "${healthCronPattern}")`);

  // ── Periodic: check campaign email replies & bounces (Default: every 10 minutes) ───
  const emailHealthCronPattern = process.env.EMAIL_HEALTH_SYNC_CRON ?? '*/10 * * * *';
  await cronDispatcherQueue.add(
    'dispatch-email-health-sync',
    {},
    {
      repeat: {
        pattern: emailHealthCronPattern,
      },
      jobId: 'email-health-sync-dispatcher',
    }
  );
  log.info(`Scheduled: 'dispatch-email-health-sync' (Pattern: "${emailHealthCronPattern}")`);

  // ── Periodic: schedule hourly email warmup tasks (Default: every 1 hour) ───
  const emailWarmupCronPattern = process.env.EMAIL_WARMUP_CRON ?? '0 * * * *';
  await cronDispatcherQueue.add(
    'dispatch-email-warmup',
    {},
    {
      repeat: {
        pattern: emailWarmupCronPattern,
      },
      jobId: 'email-warmup-dispatcher',
    }
  );
  log.info(`Scheduled: 'dispatch-email-warmup' (Pattern: "${emailWarmupCronPattern}")`);
}
