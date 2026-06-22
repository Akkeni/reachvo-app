import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { ConnectionService } from './connection.service';
import { ConnectionModel } from '@/backend/models/connection.model';
import { UnipileService } from '@/backend/services/unipile.service';
import { AuthService } from '@/backend/services/auth.service';
import { encrypt, decrypt } from '@/lib/utils/crypto';

vi.mock('@/backend/models/connection.model', () => ({
  ConnectionModel: {
    findLinkedIn: vi.fn(),
    upsertLinkedIn: vi.fn(),
    deleteLinkedIn: vi.fn(),
    findEmail: vi.fn(),
    upsertEmail: vi.fn(),
    deleteEmail: vi.fn(),
  },
}));

vi.mock('@/backend/services/unipile.service', () => ({
  UnipileService: {
    startLinkedInAuthIntent: vi.fn(),
    getLinkedInProfile: vi.fn(),
    deleteLinkedInAccount: vi.fn(),
  },
}));

vi.mock('@/backend/services/auth.service', () => ({
  AuthService: {
    logAuthEvent: vi.fn(),
  },
}));

vi.mock('@/lib/utils/crypto', () => ({
  encrypt: vi.fn((val) => `encrypted_${val}`),
  decrypt: vi.fn((val) => val.replace('encrypted_', '')),
  ACTIVE_KEY_ID: 'active-key-id',
}));

// Mock global fetch for token revocation
global.fetch = vi.fn().mockImplementation(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }));

describe('ConnectionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('connectLinkedIn', () => {
    it('successfully connects linkedin account', async () => {
      (UnipileService.startLinkedInAuthIntent as Mock).mockResolvedValue({ id: 'unipile_acc_123' });
      (UnipileService.getLinkedInProfile as Mock).mockResolvedValue({
        name: 'Steve Jobs',
        profile_picture_url: 'https://avatar.url',
        id: 'steve-jobs-urn',
      });
      (ConnectionModel.upsertLinkedIn as Mock).mockResolvedValue({ id: 'local_acc_123' });

      const result = await ConnectionService.connectLinkedIn({
        workspaceId: 'workspace_123',
        userId: 'user_123',
        liAt: 'li_at_secret',
        jsessionid: 'jsessionid_secret',
        userAgent: 'Mozilla/5.0',
        country: 'US',
      });

      expect(UnipileService.startLinkedInAuthIntent).toHaveBeenCalledWith({
        liAt: 'li_at_secret',
        userAgent: 'Mozilla/5.0',
        liA: undefined,
        country: 'US',
      });
      expect(UnipileService.getLinkedInProfile).toHaveBeenCalledWith('unipile_acc_123');
      expect(encrypt).toHaveBeenCalledWith('li_at_secret');
      expect(encrypt).toHaveBeenCalledWith('jsessionid_secret');
      expect(ConnectionModel.upsertLinkedIn).toHaveBeenCalledWith({
        workspaceId: 'workspace_123',
        userId: 'user_123',
        unipileAccountId: 'unipile_acc_123',
        encryptedLiAt: 'encrypted_li_at_secret',
        encryptedJsessionid: 'encrypted_jsessionid_secret',
        encryptedLiA: null,
        fullName: 'Steve Jobs',
        profilePictureUrl: 'https://avatar.url',
        linkedinId: 'steve-jobs-urn',
        userAgent: 'Mozilla/5.0',
        proxyUrl: undefined,
      });
      expect(AuthService.logAuthEvent).toHaveBeenCalledWith({
        userId: 'user_123',
        workspaceId: 'workspace_123',
        event: 'account_linked',
        provider: 'linkedin',
        status: 'success',
      });
      expect(result).toEqual({ success: true, accountId: 'local_acc_123' });
    });

    it('logs failure if Unipile API call throws', async () => {
      (UnipileService.startLinkedInAuthIntent as Mock).mockRejectedValue(new Error('Unipile connection timeout'));

      await expect(ConnectionService.connectLinkedIn({
        workspaceId: 'workspace_123',
        userId: 'user_123',
        liAt: 'li_at_secret',
        jsessionid: 'jsessionid_secret',
        userAgent: 'Mozilla/5.0',
      })).rejects.toThrow('Failed to connect LinkedIn account. Check credentials.');

      expect(AuthService.logAuthEvent).toHaveBeenCalledWith({
        userId: 'user_123',
        workspaceId: 'workspace_123',
        event: 'account_linked',
        provider: 'linkedin',
        status: 'failed',
        failureReason: 'Unipile connection timeout',
      });
    });
  });

  describe('disconnectLinkedIn', () => {
    it('successfully disconnects and deletes account details', async () => {
      (ConnectionModel.findLinkedIn as Mock).mockResolvedValue({
        id: 'acc_123',
        unipileAccountId: 'unipile_acc_123',
      });

      const result = await ConnectionService.disconnectLinkedIn('workspace_123', 'acc_123', 'user_123');

      expect(ConnectionModel.findLinkedIn).toHaveBeenCalledWith('acc_123', 'workspace_123');
      expect(UnipileService.deleteLinkedInAccount).toHaveBeenCalledWith('unipile_acc_123');
      expect(ConnectionModel.deleteLinkedIn).toHaveBeenCalledWith('acc_123');
      expect(AuthService.logAuthEvent).toHaveBeenCalledWith({
        userId: 'user_123',
        workspaceId: 'workspace_123',
        event: 'account_unlinked',
        provider: 'linkedin',
        status: 'success',
      });
      expect(result).toEqual({ success: true });
    });

    it('throws error if account not found in database', async () => {
      (ConnectionModel.findLinkedIn as Mock).mockResolvedValue(null);

      await expect(
        ConnectionService.disconnectLinkedIn('workspace_123', 'acc_123', 'user_123')
      ).rejects.toThrow('Account not found.');
    });
  });

  describe('connectEmail', () => {
    it('successfully encrypts credentials and upserts email details', async () => {
      (ConnectionModel.upsertEmail as Mock).mockResolvedValue({ id: 'email_acc_123' });

      const result = await ConnectionService.connectEmail({
        workspaceId: 'workspace_123',
        userId: 'user_123',
        email: 'test@gmail.com',
        provider: 'gmail',
        accessToken: 'oauth_access_token',
        refreshToken: 'oauth_refresh_token',
      });

      expect(encrypt).toHaveBeenCalledWith('oauth_access_token');
      expect(encrypt).toHaveBeenCalledWith('oauth_refresh_token');
      expect(ConnectionModel.upsertEmail).toHaveBeenCalled();
      expect(AuthService.logAuthEvent).toHaveBeenCalledWith({
        userId: 'user_123',
        workspaceId: 'workspace_123',
        event: 'account_linked',
        provider: 'gmail',
        status: 'success',
      });
      expect(result).toEqual({ success: true, accountId: 'email_acc_123' });
    });
  });

  describe('disconnectEmail', () => {
    it('disconnects email and revokes google token if gmail provider', async () => {
      (ConnectionModel.findEmail as Mock).mockResolvedValue({
        id: 'email_acc_123',
        provider: 'gmail',
        accessToken: 'encrypted_oauth_access_token',
        encryptionKeyId: 'active-key-id',
      });

      const result = await ConnectionService.disconnectEmail('workspace_123', 'email_acc_123', 'user_123');

      expect(ConnectionModel.findEmail).toHaveBeenCalledWith('email_acc_123', 'workspace_123');
      expect(decrypt).toHaveBeenCalledWith('encrypted_oauth_access_token', 'active-key-id');
      expect(global.fetch).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/revoke?token=oauth_access_token',
        expect.any(Object)
      );
      expect(ConnectionModel.deleteEmail).toHaveBeenCalledWith('email_acc_123');
      expect(result).toEqual({ success: true });
    });
  });
});
