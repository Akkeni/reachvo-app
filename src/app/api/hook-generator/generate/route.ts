import { withAuth } from '@/lib/middleware/auth.middleware';
import { HookController } from '@/backend/controllers/hook.controller';

export const POST = withAuth(async (request, context) => {
  const body = await request.json();
  return HookController.handleGenerateRequest(
    context.workspaceId,
    context.userId,
    body
  );
});
