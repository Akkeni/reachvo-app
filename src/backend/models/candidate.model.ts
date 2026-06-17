import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export class CandidateModel {
  static async getCandidates(workspaceId: string, status?: string) {
    return prisma.creatorCandidate.findMany({
      where: {
        workspaceId,
        ...(status && { status }),
      },
      orderBy: {
        candidateScore: 'desc',
      },
    });
  }

  static async getCandidateById(workspaceId: string, candidateId: string) {
    return prisma.creatorCandidate.findFirst({
      where: {
        id: candidateId,
        workspaceId,
      },
    });
  }

  static async updateCandidateStatus(workspaceId: string, candidateId: string, status: 'approved' | 'rejected') {
    return prisma.creatorCandidate.update({
      where: {
        id: candidateId,
        workspaceId,
      },
      data: {
        status,
      },
    });
  }

  static async createCandidate(data: Prisma.CreatorCandidateUncheckedCreateInput) {
    return prisma.creatorCandidate.create({
      data,
    });
  }
}
