import { withAuth } from '@/lib/middleware/auth.middleware';
import { ViralFinderController } from '@/backend/controllers/viral-finder.controller';

export const POST = withAuth(async (request, context) => {
  const body = await request.json();
  return ViralFinderController.handleAnalyzeRequest(context.workspaceId, context.userId, body);
});
