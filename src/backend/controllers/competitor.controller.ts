import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CompetitorService } from '@/backend/services/competitor.service';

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
      const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50;

      if (fetchPosts) {
        const posts = await CompetitorService.getCompetitorPosts(workspaceId, limit);
        return NextResponse.json(posts);
      } else {
        const competitors = await CompetitorService.listCompetitors(workspaceId);
        return NextResponse.json(competitors);
      }
    } catch (err: unknown) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : String(err) },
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
      return NextResponse.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  }
}
