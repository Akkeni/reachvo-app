import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CandidateService } from '@/backend/services/candidate.service';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

const ListQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

const ActionSchema = z.object({
  candidateId: z.string(),
  action: z.enum(['approve', 'reject']),
});

export class CandidateController {
  static async handleListRequest(workspaceId: string, url: string) {
    try {
      const { searchParams } = new URL(url);
      const status = searchParams.get('status') || undefined;

      const parsed = ListQuerySchema.safeParse({ status });
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const data = await CandidateService.listCandidates(workspaceId, parsed.data.status);
      return NextResponse.json(data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error listing candidates:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to retrieve candidates' },
        { status: 500 }
      );
    }
  }

  static async handleActionRequest(workspaceId: string, payload: unknown) {
    const parsed = ActionSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const { candidateId, action } = parsed.data;
      if (action === 'approve') {
        const result = await CandidateService.approveCandidate(workspaceId, candidateId);
        return NextResponse.json(result);
      } else {
        const result = await CandidateService.rejectCandidate(workspaceId, candidateId);
        return NextResponse.json(result);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error executing candidate action:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to execute candidate action' },
        { status: 500 }
      );
    }
  }
}
