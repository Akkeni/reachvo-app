import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { AuthController } from './auth.controller';
import { AuthService } from '@/backend/services/auth.service';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}));

vi.mock('@/backend/services/auth.service', () => ({
  AuthService: {
    logAuthEvent: vi.fn(),
    getUserContext: vi.fn(),
    sanitizeError: vi.fn((err) => err?.message || 'Error occurred'),
  },
}));

describe('AuthController', () => {
  let mockSupabase: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase = {
      auth: {
        signInWithOtp: vi.fn(),
        verifyOtp: vi.fn(),
        getUser: vi.fn(),
        signOut: vi.fn(),
        signInWithOAuth: vi.fn(),
        exchangeCodeForSession: vi.fn(),
      },
    };
    (createClient as Mock).mockResolvedValue(mockSupabase);
  });

  describe('handleRegister', () => {
    it('returns 400 on validation failure (invalid email)', async () => {
      const req = new Request('https://test.com/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'not-an-email', fullName: 'John Doe' }),
      });
      const res = await AuthController.handleRegister(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('Validation failed');
    });

    it('returns 200 on successful registration OTP dispatch', async () => {
      mockSupabase.auth.signInWithOtp.mockResolvedValue({ error: null });

      const req = new Request('https://test.com/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'john@acme.com', fullName: 'John Doe' }),
      });
      const res = await AuthController.handleRegister(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.message).toBe('Verification code sent successfully.');
      expect(mockSupabase.auth.signInWithOtp).toHaveBeenCalledWith({
        email: 'john@acme.com',
        options: expect.objectContaining({
          shouldCreateUser: true,
          data: { full_name: 'John Doe' },
        }),
      });
    });

    it('returns 400 and logs failure if signInWithOtp throws error', async () => {
      mockSupabase.auth.signInWithOtp.mockResolvedValue({ error: { message: 'OTP limit reached' } });

      const req = new Request('https://test.com/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: 'john@acme.com', fullName: 'John Doe' }),
      });
      const res = await AuthController.handleRegister(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBe('OTP limit reached');
      expect(AuthService.logAuthEvent).toHaveBeenCalledWith(expect.objectContaining({
        event: 'user_register_failed',
        status: 'failed',
        failureReason: 'OTP limit reached',
      }));
    });
  });

  describe('handleVerifyOtp', () => {
    it('verifies signup OTP successfully and returns session', async () => {
      mockSupabase.auth.verifyOtp.mockResolvedValue({
        data: { user: { id: 'usr_99', email: 'john@acme.com' } },
        error: null,
      });
      (AuthService.getUserContext as Mock).mockResolvedValue({
        workspaceId: 'ws_77',
        role: 'admin',
      });

      const req = new Request('https://test.com/api/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ email: 'john@acme.com', token: '12345678', type: 'signup' }),
      });
      const res = await AuthController.handleVerifyOtp(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.message).toBe('Authentication successful.');
      expect(data.user).toEqual({
        id: 'usr_99',
        email: 'john@acme.com',
        workspaceId: 'ws_77',
        role: 'admin',
      });
    });
  });

  describe('handleLogin', () => {
    it('always returns 200 on login OTP dispatch to prevent user enumeration', async () => {
      mockSupabase.auth.signInWithOtp.mockResolvedValue({ error: { message: 'Failed' } });

      const req = new Request('https://test.com/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'john@acme.com' }),
      });
      const res = await AuthController.handleLogin(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.message).toBe('If you have an account, a verification code has been sent.');
    });
  });

  describe('handleGetSession', () => {
    it('returns session information when authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'usr_99', user_metadata: { full_name: 'John Doe' } } },
        error: null,
      });
      (AuthService.getUserContext as Mock).mockResolvedValue({
        id: 'usr_99',
        email: 'john@acme.com',
        workspaceId: 'ws_77',
        role: 'admin',
      });

      const res = await AuthController.handleGetSession();
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.authenticated).toBe(true);
      expect(data.user).toEqual({
        id: 'usr_99',
        email: 'john@acme.com',
        workspaceId: 'ws_77',
        role: 'admin',
        fullName: 'John Doe',
      });
    });

    it('returns 401 when no session exists', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null }, error: new Error('No user') });

      const res = await AuthController.handleGetSession();
      expect(res.status).toBe(401);
    });
  });
});
