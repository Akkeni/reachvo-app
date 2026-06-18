import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ViralFinderService } from '@/backend/services/viral-finder.service';

const AnalyzeSchema = z.object({
  linkedinUrl: z.string().url().max(500),
});

export class ViralFinderController {
  static async handleAnalyzeRequest(workspaceId: string, userId: string, payload: unknown) {
    const result = AnalyzeSchema.safeParse(payload);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      const data = await ViralFinderService.analyzeUrl(
        workspaceId,
        userId,
        result.data.linkedinUrl
      );
      return NextResponse.json(data);
    } catch (err: unknown) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  }
}
