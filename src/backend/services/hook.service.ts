import { PostModel } from '@/backend/models/post.model';
import { AuditModel } from '@/backend/models/audit.model';
import { callFastAPI } from '@/lib/internal-api/client';

export class HookService {
  static async generateHooks(params: {
    workspaceId: string;
    userId: string;
    topic: string;
    persona: string;
    viralPostIds: string[];
  }) {
    const { workspaceId, userId, topic, persona, viralPostIds } = params;

    const posts = await PostModel.getPostsByIdsAndWorkspace(viralPostIds, workspaceId);

    if (posts.length === 0) {
      throw new Error('No valid posts found for the provided IDs');
    }

    const viralHooks = posts.map((p) => {
      const text = p.postText || '';
      const sentences = text.split(/[.!?\n]/);
      return sentences[0].substring(0, 200).trim() || text.substring(0, 100);
    });

    const start = Date.now();
    let response;
    let errorMsg = null;
    let status = 'success';

    try {
      response = await callFastAPI<{
        hooks: string[];
        provider: string;
        prompt_version: string;
      }>('/internal/generate/hooks', {
        workspace_id: workspaceId,
        topic,
        persona,
        viral_post_ids: posts.map((p) => p.id),
        viral_hooks: viralHooks,
      });
    } catch (e: unknown) {
      status = 'failed';
      errorMsg = e instanceof Error ? e.message : String(e);
      response = { hooks: [], provider: 'UNKNOWN', prompt_version: 'unknown' };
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
      errorMessage: errorMsg,
    });

    if (status === 'failed') {
      throw new Error(errorMsg || 'Failed to generate hooks');
    }

    return response;
  }
}
