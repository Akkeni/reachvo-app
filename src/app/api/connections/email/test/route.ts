import { withAuth } from '@/lib/middleware/auth.middleware';
import { ConnectionController } from '@/backend/controllers/connection.controller';

export const POST = withAuth(async (request) => {
  return ConnectionController.handleTestEmailConnection(request);
});
