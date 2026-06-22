-- AlterTable
ALTER TABLE "WarmupDailyLog" ADD CONSTRAINT "WarmupDailyLog_status_check" CHECK (status IN ('queued', 'sent', 'replied', 'moved_from_spam', 'failed'));

-- AlterTable
ALTER TABLE "WarmupThread" ADD CONSTRAINT "WarmupThread_status_check" CHECK (status IN ('active', 'pending_reply', 'completed', 'ended'));