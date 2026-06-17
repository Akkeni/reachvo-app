import { CandidateModel } from '@/backend/models/candidate.model';
import { CreatorModel } from '@/backend/models/creator.model';
import { postIngestionQueue } from '@/lib/queue/queues';

export class CandidateService {
  static async listCandidates(workspaceId: string, status?: string) {
    return CandidateModel.getCandidates(workspaceId, status);
  }

  static async approveCandidate(workspaceId: string, candidateId: string) {
    const candidate = await CandidateModel.getCandidateById(workspaceId, candidateId);
    if (!candidate) {
      throw new Error(`Candidate ${candidateId} not found in workspace ${workspaceId}`);
    }

    if (candidate.status === 'approved') {
      throw new Error(`Candidate is already approved`);
    }

    // 1. Promote to MonitoredCreator with 'standard' tier
    const creator = await CreatorModel.upsertCreator({
      workspaceId,
      linkedinUrl: candidate.linkedinUrl,
      name: candidate.name || 'Unknown Candidate',
      tier: 'standard',
    });

    // 2. Update candidate status to approved
    await CandidateModel.updateCandidateStatus(workspaceId, candidateId, 'approved');

    // 3. Enqueue ingestion job
    await postIngestionQueue.add('ingest-creator-posts', {
      workspaceId,
      creatorId: creator.id,
    });

    return { success: true, creatorId: creator.id };
  }

  static async rejectCandidate(workspaceId: string, candidateId: string) {
    const candidate = await CandidateModel.getCandidateById(workspaceId, candidateId);
    if (!candidate) {
      throw new Error(`Candidate ${candidateId} not found in workspace ${workspaceId}`);
    }

    await CandidateModel.updateCandidateStatus(workspaceId, candidateId, 'rejected');
    return { success: true };
  }
}
