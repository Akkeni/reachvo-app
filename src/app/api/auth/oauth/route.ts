import { AuthController } from '@/backend/controllers/auth.controller';

export const GET = (request: Request) => AuthController.handleOAuthInitiate(request);
