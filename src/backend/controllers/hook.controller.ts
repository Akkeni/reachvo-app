import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HookService } from '@/backend/services/hook.service';

const HookGenerateSchema = z.object({
  topic: z.string().min(3).max(500),
  persona: z.string().max(200),
  viralPostIds: z.array(z.string().cuid()).min(1).max(10),
});

export class HookController {
  static async handleGenerateRequest(
    workspaceId: string,
    userId: string,
    payload: unknown
  ) {
    const result = HookGenerateSchema.safeParse(payload);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      const data = await HookService.generateHooks({
        workspaceId,
        userId,
        topic: result.data.topic,
        persona: result.data.persona,
        viralPostIds: result.data.viralPostIds,
      });
      return NextResponse.json(data);
    } catch (err: unknown) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  }
}
