import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CandidateController } from './candidate.controller';
import { CandidateService } from '@/backend/services/candidate.service';

vi.mock('@/backend/services/candidate.service', () => ({
  CandidateService: {
    listCandidates: vi.fn(),
    approveCandidate: vi.fn(),
    rejectCandidate: vi.fn(),
  },
}));

describe('CandidateController', () => {
  const workspaceId = 'ws_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('handleListRequest', () => {
    it('returns 400 for invalid status query parameter', async () => {
      const response = await CandidateController.handleListRequest(
        workspaceId,
        'https://test.com/api/candidates?status=invalid_status'
      );
      expect(response.status).toBe(400);
    });

    it('lists pending candidates successfully', async () => {
      const mockCandidates = [{ id: 'cand_1', name: 'John Doe', status: 'pending' }];
      (CandidateService.listCandidates as Mock).mockResolvedValue(mockCandidates);

      const response = await CandidateController.handleListRequest(
        workspaceId,
        'https://test.com/api/candidates?status=pending'
      );
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual(mockCandidates);
      expect(CandidateService.listCandidates).toHaveBeenCalledWith(workspaceId, 'pending');
    });

    it('returns 500 when listCandidates service fails', async () => {
      (CandidateService.listCandidates as Mock).mockRejectedValue(new Error('List failed'));
      const response = await CandidateController.handleListRequest(
        workspaceId,
        'https://test.com/api/candidates'
      );
      expect(response.status).toBe(500);
    });
  });

  describe('handleActionRequest', () => {
    it('returns 400 on invalid payload', async () => {
      const response = await CandidateController.handleActionRequest(workspaceId, {
        candidateId: 'cand_123',
        action: 'invalid_action',
      });
      expect(response.status).toBe(400);
    });

    it('approves a candidate successfully', async () => {
      (CandidateService.approveCandidate as Mock).mockResolvedValue({ success: true });

      const response = await CandidateController.handleActionRequest(workspaceId, {
        candidateId: 'cand_123',
        action: 'approve',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({ success: true });
      expect(CandidateService.approveCandidate).toHaveBeenCalledWith(workspaceId, 'cand_123');
    });

    it('rejects a candidate successfully', async () => {
      (CandidateService.rejectCandidate as Mock).mockResolvedValue({ success: true });

      const response = await CandidateController.handleActionRequest(workspaceId, {
        candidateId: 'cand_123',
        action: 'reject',
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toEqual({ success: true });
      expect(CandidateService.rejectCandidate).toHaveBeenCalledWith(workspaceId, 'cand_123');
    });
  });
});
