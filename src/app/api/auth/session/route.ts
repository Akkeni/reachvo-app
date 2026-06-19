import { AuthController } from '@/backend/controllers/auth.controller';

export const GET = () => AuthController.handleGetSession();
