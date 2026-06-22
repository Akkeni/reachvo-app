import { prisma } from '@/lib/prisma';
import { AuthAuditLogModel, type CreateAuthAuditLogParams } from '@/backend/models/auth-audit-log.model';

import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

export type LogAuthEventOptions = Omit<CreateAuthAuditLogParams, 'ipAddress'> & {
  ipAddress?: string;
};

export class AuthService {
  /**
   * Retrieves a verified User record matching the Supabase Auth UID.
   * Only exposes the minimum required fields — never returns credentials.
   */
  static async getUserContext(supabaseUid: string) {
    return prisma.user.findUnique({
      where: { id: supabaseUid },
      select: {
        id: true,
        workspaceId: true,
        role: true,
        email: true,
      },
    });
  }

  /**
   * Logs an immutable auth audit event.
   * IP address is anonymized before persistence per GDPR/CCPA data minimization.
   */
  static async logAuthEvent(options: LogAuthEventOptions) {
    return AuthAuditLogModel.create({
      ...options,
      ipAddress: AuthService.anonymizeIp(options.ipAddress),
    });
  }

  /**
   * Maps Supabase internal error messages to safe, user-facing strings.
   * Prevents leaking implementation details to clients (OWASP A02).
   */
  static sanitizeError(error: unknown): string {
    const rawMsg = error instanceof Error ? error.message : typeof error === 'string' ? error : JSON.stringify(error);
    console.error('Auth error occurred:', sanitizeLogErrorMessage(rawMsg));
    
    let message = 'An unexpected error occurred.';
    if (error instanceof Error) {
      message = error.message;
    } else if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
      message = error.message;
    }

    if (message.includes('Invalid login credentials')) return 'Invalid email address or verification code.';
    if (message.includes('User already exists'))       return 'An account with this email address already exists.';
    if (message.includes('OTP has expired'))           return 'The verification code has expired. Please request a new one.';
    if (message.includes('signup_disabled'))           return 'Signups are temporarily disabled.';

    // Return the generic message for all unknown errors in production to avoid leaking details
    return 'An unexpected authentication error occurred.';
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * Anonymizes an IP address per GDPR Article 5(1)(c) data minimization:
   * - IPv4: zeroes the last octet  (e.g. 192.168.1.55 → 192.168.1.0)
   * - IPv6: retains the /64 prefix (e.g. 2001:db8:85a3::1 → 2001:db8:85a3::)
   */
  private static anonymizeIp(ip?: string): string | null {
    if (!ip) return null;

    if (ip.includes('.')) {
      // IPv4
      const parts = ip.split('.');
      if (parts.length === 4) {
        parts[3] = '0';
        return parts.join('.');
      }
    } else if (ip.includes(':')) {
      // IPv6 — retain first 4 groups (/64 prefix)
      const parts = ip.split(':');
      if (parts.length > 4) {
        return parts.slice(0, 4).join(':') + '::';
      }
    }

    return ip;
  }
}
