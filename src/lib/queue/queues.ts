import { Queue, QueueOptions } from 'bullmq';
import { getRedisConnection } from '@/lib/queue/redis';

// postIngestionQueue: rate-limited to 10 jobs/60s to respect Unipile limits (enforced in worker)
export const postIngestionQueue = new Queue('post-ingestion', {
  connection: getRedisConnection() as unknown as QueueOptions['connection'],
  defaultJobOptions: { 
    attempts: 3, 
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false
  },
});

export const postScoringQueue = new Queue('post-scoring', {
  connection: getRedisConnection() as unknown as QueueOptions['connection'],
  defaultJobOptions: { 
    attempts: 3, 
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false
  },
});

export const creatorEnrichmentQueue = new Queue('creator-enrichment', {
  connection: getRedisConnection() as unknown as QueueOptions['connection'],
  defaultJobOptions: { 
    attempts: 3, 
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false
  },
});

