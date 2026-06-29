import { withAuth } from '@/lib/middleware/auth.middleware';
import { OAuthConnectionController } from '@/backend/controllers/oauth-connection.controller';

export const GET = withAuth(async (request, context) => {
  return OAuthConnectionController.handleOutlookRedirect(request, context);
});
