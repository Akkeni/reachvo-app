import { PostModel } from '@/backend/models/post.model';
import { AuditModel } from '@/backend/models/audit.model';
import { HookModel } from '@/backend/models/hook.model';
import { callFastAPI } from '@/lib/internal-api/client';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

export class HookService {
  static async generateHooks(params: {
    workspaceId: string;
    userId: string;
    topic: string;
    targetAudience: string;
    linkedinUrl: string;
    tone: string;
    framework?: string;
  }) {
    const { workspaceId, userId, topic, targetAudience, linkedinUrl, tone, framework = 'general' } = params;

    // Fetch top scoring posts globally in the workspace
    const posts = await PostModel.getTopScoringPosts(workspaceId, 100);
    console.log('posts fetchedk ', posts.length);
    if (posts.length < 5) {
      throw new Error(
        'Not enough creator post data available. Please seed or ingest more creator posts first.'
      );
    }

    const start = Date.now();
    let response;
    let errorMsg = null;
    let status = 'success';

    try {
      console.log('calling fast api ', topic);
      response = await callFastAPI<{
        hooks: { hook: string; engagement_prediction: number }[];
        provider: string;
        prompt_version: string;
        cluster_lift_scores: number[];
      }>('/internal/generate/hooks', {
        workspace_id: workspaceId,
        topic,
        linkedin_url: linkedinUrl,
        target_audience: targetAudience,
        tone,
        framework,
        posts: posts.map((p) => ({
          id: p.id,
          post_text: p.postText,
          outlier_score: p.outlierScore,
        })),
      });
      console.log('response from fast api ', response);
    } catch (e: unknown) {
      status = 'failed';
      errorMsg = e instanceof Error ? e.message : String(e);
      response = { hooks: [], provider: 'UNKNOWN', prompt_version: 'unknown', cluster_lift_scores: [] };
    }

    const latencyMs = Date.now() - start;

    await AuditModel.createAiAuditLog({
      workspaceId,
      userId,
      feature: 'hook_generator',
      provider: response.provider,
      promptVersion: response.prompt_version,
      status,
      latencyMs,
      errorMessage: sanitizeLogErrorMessage(errorMsg),
    });

    if (status === 'failed') {
      throw new Error(errorMsg || 'Failed to generate hooks');
    }

    const savedGen = await HookModel.createGeneration({
      workspaceId,
      topic,
      targetAudience,
      tone,
      framework,
      generatedHooks: response.hooks,
    });

    return {
      ...response,
      generationId: savedGen.id,
    };
  }
}
