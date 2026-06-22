import { ConnectionModel } from '@/backend/models/connection.model';
import { UnipileService } from '@/backend/services/unipile.service';
import { encrypt, decrypt } from '@/lib/utils/crypto';
import { AuthService } from '@/backend/services/auth.service';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

export class ConnectionService {
  static async connectLinkedIn(params: {
    workspaceId: string;
    userId: string;
    liAt: string;
    jsessionid: string;
    liA?: string;
    userAgent: string;
    proxyUrl?: string;
    country?: string;
    ip?: string;
  }) {
    const { workspaceId, userId, liAt, jsessionid, liA, userAgent, proxyUrl, country, ip } = params;

    try {
      // Step 1: Connect to Unipile (V2)
      const authData = await UnipileService.startLinkedInAuthIntent({
        liAt,
        userAgent,
        liA,
        country,
        ip,
      });

      const unipileAccountId = authData.id;

      // Step 2: Fetch Profile Info (optional name / picture via V2 accounts details)
      let fullName = 'LinkedIn User';
      let profilePictureUrl: string | null = null;
      let linkedinId: string | null = null;

      try {
        const profile = await UnipileService.getLinkedInProfile(unipileAccountId);
        if (profile) {
          fullName = profile.name || fullName;
          profilePictureUrl = profile.profile_picture_url || null;
          linkedinId = profile.id || profile.username || null;
        }
      } catch (profileError: unknown) {
        const errStr = profileError instanceof Error ? profileError.message : String(profileError);
        console.warn('Optional profile enrichment failed:', sanitizeLogErrorMessage(errStr));
      }

      // Step 3: Encrypt Credentials
      const encryptedLiAt = encrypt(liAt);
      const encryptedJsessionid = encrypt(jsessionid);
      const encryptedLiA = liA ? encrypt(liA) : null;

      // Step 4: Persist in DB
      const record = await ConnectionModel.upsertLinkedIn({
        workspaceId,
        userId,
        unipileAccountId,
        encryptedLiAt,
        encryptedJsessionid,
        encryptedLiA,
        fullName,
        profilePictureUrl,
        linkedinId,
        userAgent,
        proxyUrl,
      });

      // Step 5: Log Event
      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_linked',
        provider: 'linkedin',
        status: 'success',
      });

      return { success: true, accountId: record.id };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('LinkedIn connection service failed:', sanitizeLogErrorMessage(errMsg));

      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_linked',
        provider: 'linkedin',
        status: 'failed',
        failureReason: sanitizeLogErrorMessage(errMsg),
      });

      throw new Error('Failed to connect LinkedIn account. Check credentials.');
    }
  }

  static async disconnectLinkedIn(workspaceId: string, accountId: string, userId: string) {
    try {
      const record = await ConnectionModel.findLinkedIn(accountId, workspaceId);
      if (!record) {
        throw new Error('Account not found.');
      }

      // Call Unipile to delete/revoke connection
      if (record.unipileAccountId) {
        try {
          await UnipileService.deleteLinkedInAccount(record.unipileAccountId);
        } catch (unipileError: unknown) {
          const errStr = unipileError instanceof Error ? unipileError.message : String(unipileError);
          console.warn('Failed to delete account on Unipile side:', sanitizeLogErrorMessage(errStr));
        }
      }

      // Delete locally
      await ConnectionModel.deleteLinkedIn(accountId);

      // Audit Log
      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_unlinked',
        provider: 'linkedin',
        status: 'success',
      });

      return { success: true };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('LinkedIn disconnect failed:', sanitizeLogErrorMessage(errMsg));
      throw new Error(errMsg.includes('Account not found') ? 'Account not found.' : 'Failed to disconnect LinkedIn account.');
    }
  }

  static async connectEmail(params: {
    workspaceId: string;
    userId: string;
    email: string;
    displayName?: string;
    provider: 'gmail' | 'outlook' | 'smtp_imap';
    senderName?: string;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: string;
    smtpHost?: string;
    smtpPort?: number;
    smtpSsl?: boolean;
    smtpLogin?: string;
    smtpPassword?: string;
    imapHost?: string;
    imapPort?: number;
    imapSsl?: boolean;
    imapLogin?: string;
    imapPassword?: string;
  }) {
    const { workspaceId, userId, email, provider } = params;

    try {
      const encryptedAccessToken = params.accessToken ? encrypt(params.accessToken) : null;
      const encryptedRefreshToken = params.refreshToken ? encrypt(params.refreshToken) : null;
      const encryptedSmtpPassword = params.smtpPassword ? encrypt(params.smtpPassword) : null;
      const encryptedImapPassword = params.imapPassword ? encrypt(params.imapPassword) : null;
      const parsedExpiresAt = params.expiresAt ? new Date(params.expiresAt) : null;

      const record = await ConnectionModel.upsertEmail({
        workspaceId,
        userId,
        email,
        displayName: params.displayName,
        provider,
        senderName: params.senderName,
        encryptedAccessToken,
        encryptedRefreshToken,
        expiresAt: parsedExpiresAt,
        smtpHost: params.smtpHost,
        smtpPort: params.smtpPort,
        smtpSsl: params.smtpSsl,
        smtpLogin: params.smtpLogin,
        encryptedSmtpPassword,
        imapHost: params.imapHost,
        imapPort: params.imapPort,
        imapSsl: params.imapSsl,
        imapLogin: params.imapLogin,
        encryptedImapPassword,
      });

      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_linked',
        provider,
        status: 'success',
      });

      return { success: true, accountId: record.id };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('Email connection service failed:', sanitizeLogErrorMessage(errMsg));

      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_linked',
        provider,
        status: 'failed',
        failureReason: sanitizeLogErrorMessage(errMsg),
      });

      throw new Error('Failed to connect email account.');
    }
  }

  static async disconnectEmail(workspaceId: string, accountId: string, userId: string) {
    try {
      const record = await ConnectionModel.findEmail(accountId, workspaceId);
      if (!record) {
        throw new Error('Account not found.');
      }

      // Revoke token via google APIs if Google OAuth
      if (record.provider === 'gmail' && typeof record.accessToken === 'string') {
        try {
          const decryptedToken = decrypt(record.accessToken, record.encryptionKeyId);
          await fetch(`https://oauth2.googleapis.com/revoke?token=${decryptedToken}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          });
        } catch (err: unknown) {
          const errStr = err instanceof Error ? err.message : String(err);
          console.warn('Failed to revoke Google OAuth token:', sanitizeLogErrorMessage(errStr));
        }
      }

      // Delete locally
      await ConnectionModel.deleteEmail(accountId);

      // Audit Log
      await AuthService.logAuthEvent({
        userId,
        workspaceId,
        event: 'account_unlinked',
        provider: record.provider,
        status: 'success',
      });

      return { success: true };
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('Email disconnect failed:', sanitizeLogErrorMessage(errMsg));
      throw new Error(errMsg.includes('Account not found') ? 'Account not found.' : 'Failed to disconnect email account.');
    }
  }
}
