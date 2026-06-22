import { ViralFinderModel } from '@/backend/models/viral-finder.model';
import { AuditModel } from '@/backend/models/audit.model';
import { CreatorModel } from '@/backend/models/creator.model';
import { callFastAPI } from '@/lib/internal-api/client';
import { Prisma } from '@prisma/client';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

import { LinkedInSeederAccountModel } from '@/backend/models/seeder-rotation';

export interface ViralFinderApiResponse {
  posts: Record<string, unknown>[];
  creator_avg_rate: number;
  llm_meta: {
    provider: string;
    latency_ms: number;
    prompt_version: string;
    status: string;
  };
}

export class ViralFinderService {
  static async analyzeUrl(workspaceId: string, userId: string, linkedinUrl: string) {
    const cached = await ViralFinderModel.getCachedResult(workspaceId, linkedinUrl);
    if (cached) {
      return cached.resultPayload;
    }

    // Check if creator is already monitored to get its avgEngagementRate
    const monitoredCreator = await CreatorModel.getMonitoredCreator(workspaceId, linkedinUrl);

    const creatorAvgRate = monitoredCreator ? monitoredCreator.avgEngagementRate : undefined;

    // Get the next rotated seeder account
    const seederAcc = await LinkedInSeederAccountModel.getNextSeederAccount();
    const headers: Record<string, string> = {};
    if (seederAcc) {
      headers['x-unipile-account-id'] = seederAcc.unipileAccountId;
    }

    let response: ViralFinderApiResponse;
    const start = Date.now();
    try {
      response = await callFastAPI<ViralFinderApiResponse>('/internal/analyze/viral-finder', {
        workspace_id: workspaceId,
        linkedin_url: linkedinUrl,
        limit: 50,
        creator_avg_rate: creatorAvgRate,
      }, headers);

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await ViralFinderModel.upsertCachedResult({
        workspaceId,
        linkedinUrl,
        resultPayload: response as unknown as Prisma.InputJsonObject,
        expiresAt,
      });

      const postsIngested = response.posts ? response.posts.length : 0;
      await AuditModel.createIngestionAuditLog({
        workspaceId,
        jobId: 'on-demand',
        pipelineType: 'viral_finder',
        status: 'success',
        postsIngested,
      });

      // AI Audit Log (from LLM metadata returned by FastAPI)
      const meta = response.llm_meta || {
        provider: 'UNKNOWN',
        prompt_version: 'viral_analysis_v1',
        latency_ms: Date.now() - start,
        status: 'success',
      };

      await AuditModel.createAiAuditLog({
        workspaceId,
        userId,
        feature: 'viral_finder',
        provider: meta.provider,
        promptVersion: meta.prompt_version,
        status: meta.status === 'success' ? 'success' : 'failed',
        latencyMs: Math.round(meta.latency_ms),
        errorMessage: meta.status !== 'success' ? 'Partial failure in LLM generation' : null,
      });

      return response;
    } catch (e: unknown) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      
      // Ingestion Log on error path
      await AuditModel.createIngestionAuditLog({
        workspaceId,
        jobId: 'on-demand',
        pipelineType: 'viral_finder',
        status: 'failed',
        errorMessage: sanitizeLogErrorMessage(errorMsg),
      });

      // AI Audit Log on error path
      await AuditModel.createAiAuditLog({
        workspaceId,
        userId,
        feature: 'viral_finder',
        provider: 'UNKNOWN',
        promptVersion: 'viral_analysis_v1',
        status: 'failed',
        latencyMs: Date.now() - start,
        errorMessage: sanitizeLogErrorMessage(errorMsg),
      });

      throw new Error(errorMsg || 'Failed to analyze viral creator');
    }
  }
}

