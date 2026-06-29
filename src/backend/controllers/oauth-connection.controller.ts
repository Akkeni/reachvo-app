import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { ConnectionService } from '@/backend/services/connection.service';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/backend/services/auth.service';
import { AuthenticatedRequestContext } from '@/lib/middleware/auth.middleware';
import { DnsWarmupCheckerService } from '@/backend/services/dns-warmup-checker.service';

const htmlResponse = (message: string) => {
  return new NextResponse(
    `<html>
      <body>
        <script>
          if (window.opener) {
            window.opener.postMessage(${JSON.stringify(message)}, window.location.origin);
          }
          window.close();
        </script>
        <p>Processing complete. You can close this window now.</p>
      </body>
    </html>`,
    { headers: { 'Content-Type': 'text/html' } }
  );
};

const initializeAccountHealthScore = async (email: string) => {
  try {
    const domain = email.split('@')[1];
    let score = 0; // Starts at 0, max 60 if all DNS checks pass. Deliverability increases later via warmup/campaigns.
    if (domain) {
      const dnsStatus = await DnsWarmupCheckerService.getAuthScore(domain);
      if (dnsStatus.spf) score += 15;
      if (dnsStatus.dkim) score += 15;
      if (dnsStatus.dmarc) score += 15;
      if (dnsStatus.mx) score += 15;
    }
    return score;
  } catch (error) {
    console.error(`[OAuthConnectionController] Error initializing health score for ${email}:`, error);
    return 60; // Fallback
  }
};

export class OAuthConnectionController {
  static async handleGoogleRedirect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    const clientId = process.env.GoogleClientId || process.env.GOOGLE_CLIENT_ID || '';
    const redirectUri = process.env.GOOGLE_REDIRECT_CRM_URI || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/connections/oauth/google/callback`;

    if (!clientId) {
      return NextResponse.json({ error: 'Google OAuth configuration missing on server (GoogleClientId).' }, { status: 500 });
    }

    const scopes = [
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', scopes.join(' '));
    authUrl.searchParams.set('access_type', 'offline');
    authUrl.searchParams.set('prompt', 'consent');

    return NextResponse.redirect(authUrl.toString());
  }

  static async handleGoogleCallback(request: Request): Promise<NextResponse> {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      return htmlResponse(`oauth_error:${errorParam}`);
    }

    if (!code) {
      return htmlResponse('oauth_error:No code parameter returned from Google.');
    }

    try {
      const supabase = await createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        return htmlResponse('oauth_error:User session expired or unauthorized.');
      }

      const userContext = await AuthService.getUserContext(user.id);
      if (!userContext) {
        return htmlResponse('oauth_error:Workspace context synchronization pending.');
      }

      const clientId = process.env.GoogleClientId || process.env.GOOGLE_CLIENT_ID || '';
      const clientSecret = process.env.GoogleClientSecret || process.env.GOOGLE_CLIENT_SECRET || '';
      const redirectUri = process.env.GOOGLE_REDIRECT_CRM_URI || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/connections/oauth/google/callback`;

      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

      const { tokens } = await oauth2Client.getToken(code);
      if (!tokens.access_token) {
        return htmlResponse('oauth_error:Failed to retrieve access token.');
      }

      oauth2Client.setCredentials(tokens);

      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      const email = userInfo.data.email;
      const name = userInfo.data.name || '';

      if (!email) {
        return htmlResponse('oauth_error:Unable to retrieve email address from profile scope.');
      }

      const initialScore = await initializeAccountHealthScore(email);
      const profilePic = userInfo.data.picture || null;

      await ConnectionService.connectEmail({
        workspaceId: userContext.workspaceId,
        userId: userContext.id,
        email: email,
        displayName: name,
        provider: 'gmail',
        senderName: name,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || undefined,
        expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : undefined,
        healthScore: initialScore,
        healthStatus: initialScore >= 60 ? 'healthy' : 'warning',
        profilePic: profilePic,
      });

      return htmlResponse(`oauth_success:${JSON.stringify({ email, displayName: name, healthScore: initialScore, profilePic })}`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return htmlResponse(`oauth_error:${errMsg}`);
    }
  }

  static async handleOutlookRedirect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    const clientId = process.env.MicrosoftClientId || process.env.MICROSOFT_CLIENT_ID || '';
    const redirectUri = process.env.MICROSOFT_REDIRECT_CRM_URI || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/connections/oauth/outlook/callback`;

    if (!clientId) {
      return NextResponse.json({ error: 'Microsoft OAuth configuration missing on server (MicrosoftClientId).' }, { status: 500 });
    }

    const scopes = [
      'offline_access',
      'https://graph.microsoft.com/Mail.Send',
      'https://graph.microsoft.com/Mail.Read',
      'https://graph.microsoft.com/User.Read'
    ];

    const authUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', scopes.join(' '));
    authUrl.searchParams.set('response_mode', 'query');
    authUrl.searchParams.set('prompt', 'consent');

    return NextResponse.redirect(authUrl.toString());
  }

  static async handleOutlookCallback(request: Request): Promise<NextResponse> {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (errorParam) {
      return htmlResponse(`oauth_error:${errorDescription || errorParam}`);
    }

    if (!code) {
      return htmlResponse('oauth_error:No code parameter returned from Microsoft.');
    }

    try {
      const supabase = await createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        return htmlResponse('oauth_error:User session expired or unauthorized.');
      }

      const userContext = await AuthService.getUserContext(user.id);
      if (!userContext) {
        return htmlResponse('oauth_error:Workspace context synchronization pending.');
      }

      const clientId = process.env.MicrosoftClientId || process.env.MICROSOFT_CLIENT_ID || '';
      const clientSecret = process.env.MicrosoftClientSecret || process.env.MICROSOFT_CLIENT_SECRET || '';
      const redirectUri = process.env.MICROSOFT_REDIRECT_CRM_URI || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3001'}/api/connections/oauth/outlook/callback`;

      const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokens = await tokenResponse.json();
      if (tokens.error) {
        return htmlResponse(`oauth_error:${tokens.error_description || tokens.error}`);
      }

      const accessToken = tokens.access_token;
      if (!accessToken) {
        return htmlResponse('oauth_error:Failed to retrieve access token.');
      }

      const profileResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const profile = await profileResponse.json();
      const email = profile.mail || profile.userPrincipalName;
      const name = profile.displayName || '';

      if (!email) {
        return htmlResponse('oauth_error:Unable to retrieve email address from profile.');
      }

      const initialScore = await initializeAccountHealthScore(email);

      let profilePic: string | null = null;
      try {
        const photoRes = await fetch('https://graph.microsoft.com/v1.0/me/photo/$value', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (photoRes.ok) {
          const buffer = await photoRes.arrayBuffer();
          profilePic = `data:image/jpeg;base64,${Buffer.from(buffer).toString('base64')}`;
        }
      } catch (photoErr) {
        console.warn('Failed to fetch Microsoft profile photo:', photoErr);
      }

      await ConnectionService.connectEmail({
        workspaceId: userContext.workspaceId,
        userId: userContext.id,
        email: email,
        displayName: name,
        provider: 'outlook',
        senderName: name,
        accessToken: accessToken,
        refreshToken: tokens.refresh_token || undefined,
        expiresAt: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : undefined,
        healthScore: initialScore,
        healthStatus: initialScore >= 60 ? 'healthy' : 'warning',
        profilePic: profilePic,
      });

      return htmlResponse(`oauth_success:${JSON.stringify({ email, displayName: name, healthScore: initialScore, profilePic })}`);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return htmlResponse(`oauth_error:${errMsg}`);
    }
  }
}
