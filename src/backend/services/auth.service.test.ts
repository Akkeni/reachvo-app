import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { User } from '@prisma/client';
import { AuthService } from './auth.service';
import { AuthAuditLogModel } from '@/backend/models/auth-audit-log.model';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('@/backend/models/auth-audit-log.model', () => ({
  AuthAuditLogModel: {
    create: vi.fn(),
  },
}));

describe('AuthService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  describe('getUserContext', () => {
    it('returns the user profile with workspace and role when found', async () => {
      const mockUser = {
        id: 'user_123',
        workspaceId: 'ws_456',
        role: 'member',
        email: 'test@example.com',
      };
      // Cast to 'User' — Prisma's type is the full User row, but the real query
      // uses `select` so only these 4 fields are returned at runtime.
      vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as unknown as User);

      const result = await AuthService.getUserContext('user_123');
      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user_123' },
        select: { id: true, workspaceId: true, role: true, email: true },
      });
    });

    it('returns null when the user is not found', async () => {
      vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
      const result = await AuthService.getUserContext('missing_uid');
      expect(result).toBeNull();
    });
  });

  // ---------------------------------------------------------------------------
  describe('logAuthEvent — IP anonymization', () => {
    it('anonymizes the last IPv4 octet before writing to the model', async () => {
      await AuthService.logAuthEvent({
        userId: 'user_123',
        workspaceId: 'ws_456',
        event: 'user_login',
        provider: 'email',
        ipAddress: '192.168.1.155',
        userAgent: 'Mozilla/5.0',
        status: 'success',
      });

      expect(AuthAuditLogModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: '192.168.1.0' })
      );
    });

    it('anonymizes IPv6 addresses to the /64 prefix', async () => {
      await AuthService.logAuthEvent({
        event: 'oauth_login_success',
        provider: 'google',
        ipAddress: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
        status: 'success',
      });

      expect(AuthAuditLogModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: '2001:0db8:85a3:0000::' })
      );
    });

    it('writes null when no IP is provided', async () => {
      await AuthService.logAuthEvent({
        event: 'user_logout',
        provider: 'email',
        status: 'success',
      });

      expect(AuthAuditLogModel.create).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: null })
      );
    });
  });

  // ---------------------------------------------------------------------------
  describe('sanitizeError', () => {
    it('maps known Supabase error strings to user-friendly messages', () => {
      expect(AuthService.sanitizeError(new Error('Invalid login credentials')))
        .toBe('Invalid email address or verification code.');

      expect(AuthService.sanitizeError(new Error('User already exists')))
        .toBe('An account with this email address already exists.');

      expect(AuthService.sanitizeError(new Error('OTP has expired')))
        .toBe('The verification code has expired. Please request a new one.');

      expect(AuthService.sanitizeError(new Error('signup_disabled')))
        .toBe('Signups are temporarily disabled.');
    });

    it('returns a generic message for unknown errors', () => {
      expect(AuthService.sanitizeError(new Error('Something unexpected happened')))
        .toBe('An unexpected authentication error occurred.');
    });

    it('handles non-Error objects gracefully', () => {
      expect(AuthService.sanitizeError(null))
        .toBe('An unexpected authentication error occurred.');
    });
  });
});
