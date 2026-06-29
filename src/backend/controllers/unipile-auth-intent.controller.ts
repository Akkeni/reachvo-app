import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ConnectionService } from '@/backend/services/connection.service';
import { ConnectionModel } from '@/backend/models/connection.model';
import { AuthenticatedRequestContext } from '@/lib/middleware/auth.middleware';

const StartIntentSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  proxyCountry: z.string().length(2).optional(),
  accountType: z.enum(['classic', 'sales_navigator', 'recruiter']).optional(),
});

const SolveCheckpointSchema = z.object({
  intentId: z.string().min(1),
  code: z.string().min(1),
});

export class UnipileAuthIntentController {
  private static getRequestUserAgent(request: Request): string {
    return request.headers.get('user-agent') || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
  }

  static async handleStartIntent(request: Request, context: AuthenticatedRequestContext) {
    try {
      const body = await request.json();
      const parsed = StartIntentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid username, password, proxy country, or account type.' }, { status: 400 });
      }

      const { username, password, proxyCountry, accountType } = parsed.data;
      const userAgent = this.getRequestUserAgent(request);

      const result = await ConnectionService.startCustomLinkedInAuthIntent({
        userId: context.userId,
        workspaceId: context.workspaceId,
        username,
        password,
        proxyCountry,
        userAgent,
        accountType,
      });

      return NextResponse.json(result);
    } catch (err: any) {
      console.error('[Unipile Custom Auth] Start failed:', err);
      const errMsg = err?.body?.detail || err?.detail || err?.message || 'Failed to start authentication intent.';
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleSolveCheckpoint(request: Request, context: AuthenticatedRequestContext) {
    try {
      const body = await request.json();
      const parsed = SolveCheckpointSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Intent ID and solve code/answer are required.' }, { status: 400 });
      }

      const { intentId, code } = parsed.data;
      const userAgent = this.getRequestUserAgent(request);

      const result = await ConnectionService.solveLinkedInCheckpoint({
        userId: context.userId,
        workspaceId: context.workspaceId,
        intentId,
        code,
        userAgent,
      });

      return NextResponse.json(result);
    } catch (err: any) {
      console.error('[Unipile Custom Auth] Solve failed:', err);
      const errMsg = err?.body?.detail || err?.detail || err?.message || 'Failed to solve checkpoint.';
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleGetIntentStatus(request: Request, context: AuthenticatedRequestContext) {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get('id') || '';

      if (!id) {
        return NextResponse.json({ error: 'Auth intent ID is required.' }, { status: 400 });
      }

      const authIntent = await ConnectionModel.findUnipileAuthIntentWithCheckpoints(id, context.workspaceId);

      if (!authIntent) {
        return NextResponse.json({ error: 'Authentication intent session not found.' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        data: authIntent,
      });
    } catch (err: any) {
      console.error('[Unipile Custom Auth] Status check failed:', err);
      return NextResponse.json({ error: err.message || 'Failed to fetch status.' }, { status: 500 });
    }
  }
}
