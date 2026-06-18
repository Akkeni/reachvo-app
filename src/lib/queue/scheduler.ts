import { cronDispatcherQueue } from './queues';

export async function setupSchedules() {
  console.log("Setting up scheduled jobs...");
  
  // Enqueue the cron dispatcher to run every 24 hours (86,400,000 ms)
  // This worker will find active creators and push them into the ingestion queue
  await cronDispatcherQueue.add(
    'dispatch-daily-ingestion',
    {},
    {
      repeat: {
        pattern: '0 0 * * *', // Run exactly at midnight every day (cron syntax)
      },
      jobId: 'daily-ingestion-dispatcher', // Prevent duplicate repeatable jobs
    }
  );

  console.log("Scheduled: 'dispatch-daily-ingestion' (Every 24 hours)");
}
