import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OAuthConnectionController } from './oauth-connection.controller';

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockReturnValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'usr_test_123' } }, error: null }),
    },
  }),
}));

vi.mock('@/backend/services/auth.service', () => ({
  AuthService: {
    getUserContext: vi.fn().mockResolvedValue({ id: 'usr_test_123', workspaceId: 'ws_test_123', role: 'member' }),
  },
}));

describe('OAuthConnectionController Redirects', () => {
  const mockContext = {
    workspaceId: 'ws_test_123',
    userId: 'usr_test_123',
    role: 'member' as const,
    params: {},
  };

  beforeEach(() => {
    process.env.GoogleClientId = 'google_client_id';
    process.env.MicrosoftClientId = 'ms_client_id';
  });

  it('redirects to Google Authorization URL correctly', async () => {
    const req = new Request('https://test.com/api/connections/oauth/google/redirect');
    const response = await OAuthConnectionController.handleGoogleRedirect(req, mockContext);

    expect(response.status).toBe(307);
    const location = response.headers.get('location');
    expect(location).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(location).toContain('client_id=google_client_id');
  });

  it('redirects to Outlook Authorization URL correctly', async () => {
    const req = new Request('https://test.com/api/connections/oauth/outlook/redirect');
    const response = await OAuthConnectionController.handleOutlookRedirect(req, mockContext);

    expect(response.status).toBe(307);
    const location = response.headers.get('location');
    expect(location).toContain('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
    expect(location).toContain('client_id=ms_client_id');
  });
});
