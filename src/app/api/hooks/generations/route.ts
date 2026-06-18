import { withAuth } from '@/lib/middleware/auth.middleware';
import { HookController } from '@/backend/controllers/hook.controller';

export const GET = withAuth(async (request, context) => {
  return HookController.handleListGenerations(context.workspaceId);
});
