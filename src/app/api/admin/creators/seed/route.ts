import { withRole } from '@/lib/middleware/auth.middleware';
import { CreatorController } from '@/backend/controllers/creator.controller';

export const POST = withRole('admin', async (request, context) => {
  const body = await request.json();
  return CreatorController.handleSeedRequest(context.workspaceId, body);
});
