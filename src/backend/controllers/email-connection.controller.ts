import { NextResponse } from 'next/server';
import { EmailConnectSchema } from '@/lib/validation/connection.schemas';
import { ConnectionService } from '@/backend/services/connection.service';
import { AuthenticatedRequestContext } from '@/lib/middleware/auth.middleware';
import { ConnectionModel } from '@/backend/models/connection.model';
import { DnsWarmupCheckerService } from '@/backend/services/dns-warmup-checker.service';
import nodemailer from 'nodemailer';
import Imap from 'imap-simple';

const initializeAccountHealthScore = async (email: string) => {
  try {
    const domain = email.split('@')[1];
    let score = 40; // baseline
    if (domain) {
      const dnsStatus = await DnsWarmupCheckerService.getAuthScore(domain);
      if (dnsStatus.spf) score += 15;
      if (dnsStatus.dkim) score += 15;
      if (dnsStatus.dmarc) score += 15;
      if (dnsStatus.mx) score += 15;
    }
    return score;
  } catch (error) {
    console.error(`[EmailConnectionController] Error initializing health score for ${email}:`, error);
    return 85;
  }
};

export class EmailConnectionController {
  static async handleEmailConnect(request: Request, context: AuthenticatedRequestContext): Promise<NextResponse> {
    try {
      const body = await request.json();
      const parsed = EmailConnectSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid input parameters.' }, { status: 400 });
      }

      const params = parsed.data;

      // 1. Verify SMTP connection if credentials are provided (SMTP/IMAP flow)
      if (params.provider === 'smtp_imap' && params.smtpHost) {
        try {
          const transporter = nodemailer.createTransport({
            host: params.smtpHost,
            port: params.smtpPort || 587,
            secure: params.smtpSsl === true,
            auth: {
              user: params.smtpLogin || '',
              pass: params.smtpPassword || '',
            },
            tls: {
              rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true,
            },
            connectionTimeout: 10000,
          });
          await transporter.verify();
        } catch (smtpError: any) {
          console.error('SMTP verification failed:', smtpError);
          const sub = smtpError.message || String(smtpError);
          const errorMsg = sub.includes('Invalid login') || sub.includes('authentication')
            ? 'SMTP Authentication failed. Please check your login credentials.'
            : sub.includes('ECONNREFUSED') || sub.includes('ETIMEDOUT')
              ? 'Could not connect to SMTP server. Please check the host and port.'
              : `SMTP Error: ${sub}`;
          return NextResponse.json({ error: errorMsg }, { status: 400 });
        }
      }

      // 2. Verify IMAP connection if credentials are provided (SMTP/IMAP flow)
      if (params.provider === 'smtp_imap' && params.imapHost) {
        try {
          const imapConfig = {
            imap: {
              user: params.imapLogin || params.smtpLogin || '',
              password: params.imapPassword || params.smtpPassword || '',
              host: params.imapHost,
              port: params.imapPort || 993,
              tls: params.imapSsl === true,
              tlsOptions: {
                rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true,
              },
              authTimeout: 10000,
            }
          };
          const connection = await Imap.connect(imapConfig);
          connection.end();
        } catch (imapError: any) {
          console.error('IMAP verification failed:', imapError);
          const sub = imapError.message || String(imapError);
          const errorMsg = sub.includes('AUTHENTICATIONFAILED') || sub.includes('Invalid credentials')
            ? 'IMAP Authentication failed. Please check your login credentials.'
            : sub.includes('ECONNREFUSED') || sub.includes('ETIMEDOUT')
              ? 'Could not connect to IMAP server. Please check the host and port.'
              : `IMAP Error: ${sub}`;
          return NextResponse.json({ error: errorMsg }, { status: 400 });
        }
      }

      // 3. Initialize Health Score
      const initialScore = await initializeAccountHealthScore(params.email);

      // 4. Save connection
      const result = await ConnectionService.connectEmail({
        workspaceId: context.workspaceId,
        userId: context.userId,
        ...params,
        healthScore: initialScore,
        healthStatus: initialScore >= 45 ? 'healthy' : 'warning',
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
