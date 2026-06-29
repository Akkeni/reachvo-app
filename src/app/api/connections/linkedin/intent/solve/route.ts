import { withAuth } from '@/lib/middleware/auth.middleware';
import { UnipileAuthIntentController } from '@/backend/controllers/unipile-auth-intent.controller';

export const POST = withAuth(async (request, context) => {
  return UnipileAuthIntentController.handleSolveCheckpoint(request, context);
});
