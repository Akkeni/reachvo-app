import { NextResponse } from 'next/server';
import { LinkedInConnectSchema, EmailConnectSchema } from '@/lib/validation/connection.schemas';
import { ConnectionService } from '@/backend/services/connection.service';
import { AuthenticatedRequestContext } from '@/lib/middleware/auth.middleware';
import { getLocationFromIP } from '@/backend/services/ip.service';
import { ConnectionModel } from '@/backend/models/connection.model';
import nodemailer from 'nodemailer';

export class ConnectionController {
  static async handleLinkedInConnect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const body = await request.json();
      const parsed = LinkedInConnectSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid input parameters.' }, { status: 400 });
      }

      // 1. Extract IP address from request headers
      let userIp = request.headers.get('x-forwarded-for') || '';
      if (userIp && userIp.includes(',')) {
        userIp = userIp.split(',')[0].trim();
      }

      // 2. Perform geolocation IP lookup matching Skoop's flow
      let country: string | undefined = undefined;
      let ip: string | undefined = undefined;

      if (userIp && userIp !== '::1' && userIp !== '127.0.0.1' && userIp !== 'localhost') {
        const locationData = await getLocationFromIP(userIp);
        if (locationData) {
          country = locationData.country_code;
          ip = userIp;
        }
      }

      const result = await ConnectionService.connectLinkedIn({
        workspaceId: context.workspaceId,
        userId: context.userId,
        ...parsed.data,
        country,
        ip,
      });
      return NextResponse.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleLinkedInDisconnect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      let accountId = '';
      const { searchParams } = new URL(request.url);
      accountId = searchParams.get('id') || '';

      if (!accountId) {
        try {
          const body = await request.json();
          accountId = body.id || '';
        } catch {
          // ignore
        }
      }

      if (!accountId) {
        return NextResponse.json({ error: 'Account ID is required.' }, { status: 400 });
      }

      const result = await ConnectionService.disconnectLinkedIn(context.workspaceId, accountId, context.userId);
      return NextResponse.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const status = errMsg.includes('Account not found') ? 404 : 500;
      return NextResponse.json({ error: errMsg }, { status });
    }
  }

  static async handleEmailConnect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const body = await request.json();
      const parsed = EmailConnectSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid input parameters.' }, { status: 400 });
      }

      const result = await ConnectionService.connectEmail({
        workspaceId: context.workspaceId,
        userId: context.userId,
        ...parsed.data,
      });
      return NextResponse.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleEmailDisconnect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      let accountId = '';
      const { searchParams } = new URL(request.url);
      accountId = searchParams.get('id') || '';

      if (!accountId) {
        try {
          const body = await request.json();
          accountId = body.id || '';
        } catch {
          // ignore
        }
      }

      if (!accountId) {
        return NextResponse.json({ error: 'Account ID is required.' }, { status: 400 });
      }

      const result = await ConnectionService.disconnectEmail(context.workspaceId, accountId, context.userId);
      return NextResponse.json(result);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const status = errMsg.includes('Account not found') ? 404 : 500;
      return NextResponse.json({ error: errMsg }, { status });
    }
  }

  static async handleGetLinkedInAccounts(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const accounts = await ConnectionModel.getLinkedInAccounts(context.workspaceId, context.userId);
      return NextResponse.json({ success: true, data: accounts });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleGetLinkedInStatus(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const accounts = await ConnectionModel.getLinkedInAccounts(context.workspaceId, context.userId);
      if (accounts.length > 0) {
        const account = accounts[0];
        return NextResponse.json({ connected: true, account });
      }
      return NextResponse.json({ connected: false });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleUpdateLinkedInSettings(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const { searchParams } = new URL(request.url);
      const unipileAccountId = searchParams.get('id') || '';
      if (!unipileAccountId) {
        return NextResponse.json({ error: 'Account ID is required.' }, { status: 400 });
      }

      const body = await request.json();
      const allowedFields = [
        'maxVisitsPer24h',
        'maxPostRetrievalsPer24h',
        'maxPostCommentsPer24h',
        'maxFollowsPer24h',
        'maxNetworkChecksPer24h',
        'inviteRampUpPerDay',
        'maxInvitesPer24h',
        'maxWithdrawalsPer24h',
        'maxLikesPer24h',
        'maxEndorsementsPer24h',
        'maxMessagesPer24h',
        'maxInmailsPer24h',
        'maxSalesNavMessagesPer24h',
        'isWarmup',
        'accountType'
      ];

      const filtered: Record<string, unknown> = {};
      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          filtered[field] = body[field];
        }
      }

      if (filtered.accountType) {
        const type = filtered.accountType as string;
        const limits = {
          maxVisitsPer24h: 30,
          maxInvitesPer24h: 20,
          maxMessagesPer24h: 30,
          maxFollowsPer24h: 20,
          maxInmailsPer24h: 0,
          maxSalesNavMessagesPer24h: 0
        };

        if (type === 'premium') {
          limits.maxVisitsPer24h = 80;
          limits.maxInvitesPer24h = 35;
          limits.maxMessagesPer24h = 70;
          limits.maxFollowsPer24h = 40;
          limits.maxInmailsPer24h = 3;
        } else if (type === 'sales_navigator') {
          limits.maxVisitsPer24h = 120;
          limits.maxInvitesPer24h = 50;
          limits.maxMessagesPer24h = 120;
          limits.maxFollowsPer24h = 80;
          limits.maxInmailsPer24h = 10;
          limits.maxSalesNavMessagesPer24h = 100;
        }
        Object.assign(filtered, limits);
      }

      if (filtered.isWarmup !== undefined) {
        if (filtered.isWarmup) {
          filtered.warmupStartedAt = new Date();
        } else {
          filtered.warmupStartedAt = null;
        }
      }

      await ConnectionModel.updateLinkedInSettings(unipileAccountId, context.workspaceId, context.userId, filtered);
      return NextResponse.json({ success: true, message: 'LinkedIn settings updated successfully.' });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleGetEmailAccounts(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const accounts = await ConnectionModel.getEmailAccounts(context.workspaceId, context.userId);
      return NextResponse.json({ success: true, data: accounts });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleUpdateEmailSettings(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const { searchParams } = new URL(request.url);
      const accountId = searchParams.get('id') || '';
      if (!accountId) {
        return NextResponse.json({ error: 'Account ID is required.' }, { status: 400 });
      }

      const body = await request.json();
      const allowedFields = [
        'dailyLimit',
        'isWarmup',
        'autoWarmup'
      ];

      const filtered: Record<string, unknown> = {};
      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          filtered[field] = body[field];
        }
      }

      if (filtered.isWarmup !== undefined) {
        if (filtered.isWarmup) {
          filtered.warmupStartedAt = new Date();
        } else {
          filtered.warmupStartedAt = null;
        }
      }

      await ConnectionModel.updateEmailSettings(accountId, context.workspaceId, context.userId, filtered);
      return NextResponse.json({ success: true, message: 'Email settings updated successfully.' });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
  }

  static async handleTestEmailConnection(request: Request): Promise<NextResponse> {
    try {
      const body = await request.json();
      const { smtpHost, smtpPort, smtpSsl, smtpLogin, smtpPassword } = body;

      if (!smtpHost || !smtpPort || !smtpLogin || !smtpPassword) {
        return NextResponse.json({ error: 'Missing SMTP connection settings.' }, { status: 400 });
      }

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: parseInt(smtpPort, 10),
        secure: smtpSsl === true || smtpSsl === 'true',
        auth: {
          user: smtpLogin,
          pass: smtpPassword,
        },
        connectionTimeout: 10000,
      });

      await transporter.verify();
      return NextResponse.json({ success: true, message: 'SMTP settings verified successfully.' });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ success: false, error: errMsg }, { status: 400 });
    }
  }
}
