import { withAuth } from '@/lib/middleware/auth.middleware';
import { HookController } from '@/backend/controllers/hook.controller';

export const PATCH = withAuth(async (request, context) => {
  const body = await request.json();
  // We extract the generationId (named "id") from context.params in App Router
  const generationId = context.params.id;

  return HookController.handleSelectHook(
    context.workspaceId,
    generationId,
    body
  );
});
