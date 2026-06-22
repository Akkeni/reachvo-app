import { NextResponse } from 'next/server';
import { z } from 'zod';
import { HookService } from '@/backend/services/hook.service';
import { HookModel } from '@/backend/models/hook.model';

import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

// Re-use LinkedIn profile URL pattern for early Zod validation
const LINKEDIN_PROFILE_RE = /^https?:\/\/(?:[a-z0-9\-]+\.)?linkedin\.com\/in\/[^/?#\s]+\/?(?:[?#].*)?$/i;

const HookGenerateSchema = z.object({
  topic: z.string().min(3).max(500),
  targetAudience: z.string().min(3).max(200),
  linkedinUrl: z.string().url().refine((url) => LINKEDIN_PROFILE_RE.test(url), {
    message: 'Invalid LinkedIn profile URL format',
  }),
  tone: z.string().max(50).optional().default('professional'),
  framework: z.string().max(50).optional().default('general'),
});

const HookSelectSchema = z.object({
  hookText: z.string().min(1),
});

const HookFeedbackSchema = z.object({
  hookText: z.string().min(1),
  rating: z.enum(['good', 'bad']),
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
        targetAudience: result.data.targetAudience,
        linkedinUrl: result.data.linkedinUrl,
        tone: result.data.tone,
        framework: result.data.framework || 'general',
      });
      return NextResponse.json(data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error generating hooks:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to generate hooks' },
        { status: 500 }
      );
    }
  }

  static async handleSelectHook(
    workspaceId: string,
    generationId: string,
    payload: unknown
  ) {
    const result = HookSelectSchema.safeParse(payload);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      const updatedGen = await HookModel.selectHook(
        workspaceId,
        generationId,
        result.data.hookText
      );
      return NextResponse.json({ success: true, data: updatedGen });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error selecting hook:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to select hook' },
        { status: 500 }
      );
    }
  }

  static async handleLogFeedback(
    workspaceId: string,
    generationId: string,
    payload: unknown
  ) {
    const result = HookFeedbackSchema.safeParse(payload);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      const updatedGen = await HookModel.logFeedback({
        workspaceId,
        generationId,
        hookText: result.data.hookText,
        rating: result.data.rating,
      });
      return NextResponse.json({ success: true, data: updatedGen });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error logging hook feedback:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to log feedback' },
        { status: 500 }
      );
    }
  }

  static async handleGetAnalytics(workspaceId: string) {
    try {
      const analytics = await HookModel.getAnalytics(workspaceId);
      return NextResponse.json(analytics);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error getting hook analytics:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to retrieve hook analytics' },
        { status: 500 }
      );
    }
  }

  static async handleListGenerations(workspaceId: string) {
    try {
      const list = await HookModel.listGenerations(workspaceId);
      return NextResponse.json(list);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Error listing hook generations:', sanitizeLogErrorMessage(errMsg));
      return NextResponse.json(
        { error: 'Failed to list hook generations' },
        { status: 500 }
      );
    }
  }
}
