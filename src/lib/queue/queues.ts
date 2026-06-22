import { Queue, QueueOptions } from 'bullmq';
import { getRedisConnection } from '@/lib/queue/redis';

const connection = getRedisConnection() as unknown as QueueOptions['connection'];

const DEFAULT_OPTIONS: QueueOptions = {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: { count: 10 },
  },
};

// postIngestionQueue: rate-limited to 10 jobs/60s to respect Unipile limits (enforced in worker)
export const postIngestionQueue = new Queue('post-ingestion', DEFAULT_OPTIONS);
export const postScoringQueue = new Queue('post-scoring', DEFAULT_OPTIONS);
export const creatorEnrichmentQueue = new Queue('creator-enrichment', DEFAULT_OPTIONS);
export const competitorIngestionQueue = new Queue('competitor-ingestion', DEFAULT_OPTIONS);
export const competitorScoringQueue = new Queue('competitor-scoring', DEFAULT_OPTIONS);

export const cronDispatcherQueue = new Queue('cron-dispatcher', {
  connection,
  defaultJobOptions: {
    attempts: 1, // Dispatcher jobs don't need retries; they just enqueue other jobs
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export const warmupQueue = new Queue('warmup', DEFAULT_OPTIONS);


