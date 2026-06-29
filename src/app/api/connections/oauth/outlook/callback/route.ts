import { OAuthConnectionController } from '@/backend/controllers/oauth-connection.controller';

export async function GET(request: Request) {
  return OAuthConnectionController.handleOutlookCallback(request);
}
