import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/backend/services/auth.service';
import {
  RegisterSchema,
  VerifyOtpSchema,
  LoginSchema,
  OAuthProviderSchema,
} from '@/lib/validation/auth.schemas';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractRequestMeta(request: Request) {
  return {
    ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
  };
}

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export class AuthController {
  /**
   * Sends an OTP code to the provided email to complete registration.
   * The Supabase trigger auto-provisions a User + Workspace on first OTP verification.
   */
  static async handleRegister(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);

    const body = await request.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, fullName } = parsed.data;
    const supabase = await createClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        data: { full_name: fullName },
        emailRedirectTo: `${appUrl}/api/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      await AuthService.logAuthEvent({
        event: 'user_register_failed',
        provider: 'email',
        ipAddress,
        userAgent,
        status: 'failed',
        failureReason: error.message,
      });
      return NextResponse.json(
        { error: AuthService.sanitizeError(error) },
        { status: 400 }
      );
    }

    await AuthService.logAuthEvent({ event: 'user_registered', provider: 'email', ipAddress, userAgent, status: 'success' });
    return NextResponse.json({ message: 'Verification code sent successfully.' }, { status: 200 });
  }

  /**
   * Verifies the OTP code and establishes an authenticated session.
   */
  static async handleVerifyOtp(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);

    const body = await request.json().catch(() => null);
    const parsed = VerifyOtpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email, token, type } = parsed.data;
    const supabase = await createClient();

    const { data: { user }, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: type === 'signup' ? 'email' : 'recovery',
    });

    if (error || !user) {
      await AuthService.logAuthEvent({
        event: 'otp_verification_failed',
        provider: 'email',
        ipAddress,
        userAgent,
        status: 'failed',
        failureReason: error?.message,
      });
      return NextResponse.json(
        { error: AuthService.sanitizeError(error) },
        { status: 400 }
      );
    }

    const userContext = await AuthService.getUserContext(user.id);

    await AuthService.logAuthEvent({
      userId: user.id,
      workspaceId: userContext?.workspaceId,
      event: 'user_verified',
      provider: 'email',
      ipAddress,
      userAgent,
      status: 'success',
    });

    return NextResponse.json({
      message: 'Authentication successful.',
      user: {
        id: user.id,
        email: user.email,
        workspaceId: userContext?.workspaceId,
        role: userContext?.role,
      },
    });
  }

  /**
   * Dispatches a magic-link / OTP code for existing user login.
   * Always returns 200 to prevent user enumeration (OWASP A01).
   */
  static async handleLogin(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);

    const body = await request.json().catch(() => null);
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const supabase = await createClient();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${appUrl}/api/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      await AuthService.logAuthEvent({
        event: 'user_login_failed',
        provider: 'email',
        ipAddress,
        userAgent,
        status: 'failed',
        failureReason: error.message,
      });
    } else {
      await AuthService.logAuthEvent({ event: 'login_otp_dispatched', provider: 'email', ipAddress, userAgent, status: 'success' });
    }

    // Always return 200 — prevents revealing whether the email account exists
    return NextResponse.json(
      { message: 'If you have an account, a verification code has been sent.' },
      { status: 200 }
    );
  }

  /**
   * Terminates the active session and clears cookies.
   */
  static async handleLogout(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const userContext = await AuthService.getUserContext(user.id);
      await supabase.auth.signOut();
      await AuthService.logAuthEvent({
        userId: user.id,
        workspaceId: userContext?.workspaceId,
        event: 'user_logout',
        provider: 'email',
        ipAddress,
        userAgent,
        status: 'success',
      });
    }

    return NextResponse.json({ message: 'Logged out successfully.' });
  }

  /**
   * Returns the current session context (workspaceId, role, email).
   * Returns 401 if no valid session exists.
   */
  static async handleGetSession() {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const userContext = await AuthService.getUserContext(user.id);

    if (!userContext) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: userContext.id,
        email: userContext.email,
        workspaceId: userContext.workspaceId,
        role: userContext.role,
        fullName: user.user_metadata?.full_name || null,
      },
    });
  }

  /**
   * Initiates an OAuth redirect to Google or LinkedIn using PKCE.
   */
  static async handleOAuthInitiate(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);
    const { searchParams } = new URL(request.url);

    const parsed = OAuthProviderSchema.safeParse({ provider: searchParams.get('provider') });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid or missing provider parameter.' }, { status: 400 });
    }

    const { provider } = parsed.data;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${appUrl}/api/auth/callback`,
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    });

    if (error || !data.url) {
      await AuthService.logAuthEvent({
        event: 'oauth_initiation_failed',
        provider,
        ipAddress,
        userAgent,
        status: 'failed',
        failureReason: error?.message,
      });
      return NextResponse.json({ error: 'Failed to initiate OAuth flow.' }, { status: 400 });
    }

    return NextResponse.redirect(data.url);
  }

  /**
   * Exchanges the OAuth authorization code for a session cookie.
   * Fires on return from Google / LinkedIn OAuth provider.
   */
  static async handleOAuthCallback(request: Request) {
    const { ipAddress, userAgent } = extractRequestMeta(request);
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get('code');
    const next = searchParams.get('next') ?? '/dashboard';

    if (!code) {
      return NextResponse.redirect(`${origin}/login?error=missing_code`);
    }

    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !user) {
      await AuthService.logAuthEvent({
        event: 'oauth_callback_failed',
        provider: 'oauth',
        ipAddress,
        userAgent,
        status: 'failed',
        failureReason: error?.message,
      });
      return NextResponse.redirect(`${origin}/login?error=auth_failed`);
    }

    const userContext = await AuthService.getUserContext(user.id);

    await AuthService.logAuthEvent({
      userId: user.id,
      workspaceId: userContext?.workspaceId,
      event: 'oauth_login_success',
      provider: user.app_metadata?.provider ?? 'oauth',
      ipAddress,
      userAgent,
      status: 'success',
    });

    return NextResponse.redirect(`${origin}${next}`);
  }
}
