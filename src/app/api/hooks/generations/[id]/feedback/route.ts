import { withAuth } from '@/lib/middleware/auth.middleware';
import { HookController } from '@/backend/controllers/hook.controller';

export const POST = withAuth(async (request, context) => {
  const body = await request.json();
  const generationId = context.params.id;

  return HookController.handleLogFeedback(
    context.workspaceId,
    generationId,
    body
  );
});
