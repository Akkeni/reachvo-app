import { withAuth } from '@/lib/middleware/auth.middleware';
import { EmailConnectionController } from '@/backend/controllers/email-connection.controller';

export const POST = withAuth(async (request) => {
  return EmailConnectionController.handleTestEmailConnection(request);
});
