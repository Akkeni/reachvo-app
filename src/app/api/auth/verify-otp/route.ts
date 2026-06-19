import { AuthController } from '@/backend/controllers/auth.controller';

export const POST = (request: Request) => AuthController.handleVerifyOtp(request);
