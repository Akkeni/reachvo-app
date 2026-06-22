import { Worker, Job, ConnectionOptions } from 'bullmq';
import { createDedicatedRedisConnection } from '@/lib/queue/redis';
import { getWorkerLogger } from '@/lib/utils/worker-logger';
import { EmailWarmupService } from '../services/email-warmup.service';
import { WarmupModel } from '../models/warmup.model';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

const log = getWorkerLogger('warmup');

export const processWarmupJob = async (job: Job) => {
  const { name, data } = job;
  log.info(`Warmup worker job started: ${name}`, { jobId: job.id, data: { ...data, body: undefined } });

  try {
    if (name === 'send-email') {
      const { senderId, recipientId, dailyLogId } = data;
      const result = await EmailWarmupService.sendSingleWarmupEmail(senderId, recipientId, dailyLogId);
      log.info('Warmup send-email job completed successfully', { jobId: job.id, threadId: result.threadId });
      return { success: true, threadId: result.threadId };
    }

    if (name === 'send-reply') {
      const { recipientAccountId, senderEmail, subject, body, messageId, threadId, isSpamRecovery, dailyLogId, landingCategory } = data;
      
      const recipientAccount = await WarmupModel.getWarmupAccountWithCredentials(recipientAccountId);
      if (!recipientAccount) {
        throw new Error(`Recipient warmup account with ID ${recipientAccountId} not found`);
      }

      await EmailWarmupService.handleIncomingWarmup(
        recipientAccount,
        senderEmail,
        subject,
        body,
        messageId,
        threadId,
        isSpamRecovery,
        dailyLogId,
        landingCategory
      );
      
      log.info('Warmup send-reply job completed successfully', { jobId: job.id });
      return { success: true };
    }

    log.warn(`Unknown job name in warmup queue: ${name}`, { jobId: job.id });
    return { success: false, error: 'Unknown job type' };
  } catch (error: any) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    log.error(`Warmup worker job failed: ${name}`, {
      jobId: job.id,
      error: sanitizeLogErrorMessage(errorMsg),
    });
    throw error;
  }
};

export const warmupWorker = new Worker(
  'warmup',
  processWarmupJob,
  {
    connection: createDedicatedRedisConnection() as unknown as ConnectionOptions,
    concurrency: 5,
  }
);
