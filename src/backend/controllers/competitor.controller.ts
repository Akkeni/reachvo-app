import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CompetitorService } from '@/backend/services/competitor.service';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

const TrackCompetitorSchema = z.object({
  competitors: z.array(
    z.object({
      linkedinUrl: z.string().url(),
      name: z.string().min(1),
    })
  ).min(1),
});

export class CompetitorController {
  static async handleListRequest(workspaceId: string, url: string) {
    try {
      const { searchParams } = new URL(url);
      const fetchPosts = searchParams.get('posts') === 'true';
      
      let limit = 50;
      const rawLimit = searchParams.get('limit');
      if (rawLimit) {
        const parsedLimit = parseInt(rawLimit, 10);
        if (!isNaN(parsedLimit) && parsedLimit > 0) {
          limit = Math.min(parsedLimit, 100);
        } else {
          return NextResponse.json({ error: 'Limit must be a positive integer.' }, { status: 400 });
        }
      }

      if (fetchPosts) {
        const posts = await CompetitorService.getCompetitorPosts(workspaceId, limit);
        return NextResponse.json(posts);
      } else {
        const competitors = await CompetitorService.listCompetitors(workspaceId);
        return NextResponse.json(competitors);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error listing competitors:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to retrieve competitors or posts' },
        { status: 500 }
      );
    }
  }

  static async handleTrackRequest(workspaceId: string, payload: unknown) {
    const parsed = TrackCompetitorSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const result = await CompetitorService.trackCompetitors({
        workspaceId,
        competitors: parsed.data.competitors,
      });
      return NextResponse.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error tracking competitors:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to track competitors' },
        { status: 500 }
      );
    }
  }
}
