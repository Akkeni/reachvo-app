import { prisma } from '@/lib/prisma';

export class AuditModel {
  static async createIngestionAuditLog(params: {
    workspaceId: string;
    jobId: string;
    pipelineType: string;
    status: string;
  }) {
    const { workspaceId, jobId, pipelineType, status } = params;
    return prisma.ingestionAuditLog.create({
      data: {
        workspaceId,
        jobId,
        pipelineType,
        status,
      },
    });
  }

  static async createAiAuditLog(params: {
    workspaceId: string;
    userId: string;
    feature: string;
    provider: string;
    promptVersion: string;
    status: string;
    latencyMs: number;
    errorMessage: string | null;
  }) {
    const {
      workspaceId,
      userId,
      feature,
      provider,
      promptVersion,
      status,
      latencyMs,
      errorMessage,
    } = params;
    return prisma.aiAuditLog.create({
      data: {
        workspaceId,
        userId,
        feature,
        provider,
        promptVersion,
        status,
        latencyMs,
        errorMessage,
      },
    });
  }
}
