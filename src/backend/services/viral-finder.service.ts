import { ViralFinderModel } from '@/backend/models/viral-finder.model';
import { AuditModel } from '@/backend/models/audit.model';
import { callFastAPI } from '@/lib/internal-api/client';
import { Prisma } from '@prisma/client';

export class ViralFinderService {
  static async analyzeUrl(workspaceId: string, linkedinUrl: string) {
    const cached = await ViralFinderModel.getCachedResult(workspaceId, linkedinUrl);
    if (cached) {
      return cached.resultPayload;
    }

    const response = await callFastAPI<Prisma.InputJsonObject>('/internal/analyze/viral-finder', {
      workspace_id: workspaceId,
      linkedin_url: linkedinUrl,
      limit: 10,
    });

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await ViralFinderModel.upsertCachedResult({
      workspaceId,
      linkedinUrl,
      resultPayload: response,
      expiresAt,
    });

    await AuditModel.createIngestionAuditLog({
      workspaceId,
      jobId: 'on-demand',
      pipelineType: 'viral_finder',
      status: 'success',
    });

    return response;
  }
}
