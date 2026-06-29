import { z } from 'zod';

export const LinkedInConnectSchema = z.object({
  liAt: z.string().min(1),
  jsessionid: z.string().min(1),
  liA: z.string().optional(),
  userAgent: z.string().min(1),
  proxyUrl: z.string().url().optional(),
  proxyCountry: z.string().length(2).optional(),
  accountType: z.enum(['classic', 'sales_navigator', 'recruiter']).optional(),
});

export const EmailConnectSchema = z.object({
  email: z.string().email(),
  displayName: z.string().optional(),
  provider: z.enum(['gmail', 'outlook', 'smtp_imap']),
  senderName: z.string().optional(),
  
  // OAuth (gmail/outlook)
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  expiresAt: z.string().datetime().optional(),

  // SMTP/IMAP
  smtpHost: z.string().optional(),
  smtpPort: z.number().int().optional(),
  smtpSsl: z.boolean().optional(),
  smtpLogin: z.string().optional(),
  smtpPassword: z.string().optional(),
  imapHost: z.string().optional(),
  imapPort: z.number().int().optional(),
  imapSsl: z.boolean().optional(),
  imapLogin: z.string().optional(),
  imapPassword: z.string().optional(),
});
