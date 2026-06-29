import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';
// Correct SDK import paths discovered via runtime inspection:
//   createClient lives in @unipile/sdk/dist/client/index (not @unipile/sdk/dist/client)
//   Service classes live in @unipile/sdk/dist/index      (not @unipile/sdk)
import { createClient } from '@unipile/sdk/dist/client/index';
import {
  UnipileAccounts,
  UnipileUsers,
  UnipileMessaging,
  UnipileWebhooks,
  UnipileHostedAuth,
  UnipileCustomAuth,
  UnipilePosts,
  UnipileLinkedIn
} from '@unipile/sdk/dist/index';

export class UnipileService {
  /** Singleton cache holding the SDK client and all service instances. */
  private static cachedClient: {
    client: ReturnType<typeof createClient>;
    accounts: UnipileAccounts;
    users: UnipileUsers;
    messaging: UnipileMessaging;
    webhooks: UnipileWebhooks;
    hostedAuth: UnipileHostedAuth;
    customAuth: UnipileCustomAuth;
    posts: UnipilePosts;
    linkedin: UnipileLinkedIn;
  } | null = null;

  private static getApiConfig() {
    const unipileKey = process.env.UNIPILE_API_KEY;
    const unipileUrl = process.env.UNIPILE_BASE_URL;

    if (!unipileKey || !unipileUrl) {
      throw new Error('Unipile parameters are not configured on the server.');
    }

    // SDK adds /v2 internally — strip it from the env var if present
    const cleanUrl = unipileUrl.replace(/\/v2\/?$/, '');
    return { unipileKey, cleanUrl };
  }

  private static isWebhookInitialized = false;

  private static getClient() {
    if (!this.cachedClient) {
      const { unipileKey, cleanUrl } = this.getApiConfig();
      const client = createClient({
        baseUrl: cleanUrl,
        auth: unipileKey,
        responseStyle: 'data',
        throwOnError: true,
      });

      this.cachedClient = {
        client,
        accounts: new UnipileAccounts({ client }),
        users: new UnipileUsers({ client }),
        messaging: new UnipileMessaging({ client }),
        webhooks: new UnipileWebhooks({ client }),
        hostedAuth: new UnipileHostedAuth({ client }),
        customAuth: new UnipileCustomAuth({ client }),
        posts: new UnipilePosts({ client }),
        linkedin: new UnipileLinkedIn({ client }),
      };

      this.autoInitializeWebhook().catch((err) => {
        console.error('[Unipile] Webhook auto-init background error:', err);
      });
    }
    return this.cachedClient;
  }

  /**
   * Automatically registers a webhook on Unipile for campaign callbacks.
   * Caches the registered webhook ID and signature secret in the database settings.
   */
  static async autoInitializeWebhook() {
    if (this.isWebhookInitialized) return;
    this.isWebhookInitialized = true;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || '';
    if (!appUrl || appUrl.includes('localhost') || appUrl.includes('127.0.0.1')) {
      console.log('[Unipile Webhook Init] Localhost/empty host detected, bypassing auto-registration.');
      return;
    }

    try {
      const { prisma } = await import('@/lib/prisma');
      const existingSetting = await prisma.systemSetting.findUnique({
        where: { key: 'unipile_webhook_id' }
      });
      if (existingSetting) {
        return; // Webhook already registered
      }

      console.log('[Unipile Webhook Init] Verifying webhooks on Unipile...');
      const webhookUrl = `${appUrl}/api/unipile/webhook`;
      const clientDetails = this.getClient();
      
      const response: any = await clientDetails.webhooks.listWebhookEndpoints();
      const webhooks = response?.data || [];
      const matchingWebhook = webhooks.find((w: any) => w.url === webhookUrl);

      if (matchingWebhook) {
        console.log('[Unipile Webhook Init] Found existing matching webhook on Unipile.');
        await prisma.systemSetting.upsert({
          where: { key: 'unipile_webhook_id' },
          update: { value: matchingWebhook.id },
          create: { key: 'unipile_webhook_id', value: matchingWebhook.id }
        });
        if (matchingWebhook.secret) {
          await prisma.systemSetting.upsert({
            where: { key: 'unipile_webhook_secret' },
            update: { value: matchingWebhook.secret },
            create: { key: 'unipile_webhook_secret', value: matchingWebhook.secret }
          });
        }
        return;
      }

      console.log('[Unipile Webhook Init] Registering new webhook on Unipile...');
      const newWebhook: any = await clientDetails.webhooks.createWebhookEndpoint({
        body: {
          url: webhookUrl,
          trigger_events: [
            'message.new',
            'message.update',
            'relation.request.accept',
            'account.status.disconnected',
            'account.status.errored',
            'account.status.paused'
          ]
        }
      });

      if (newWebhook?.id) {
        await prisma.systemSetting.upsert({
          where: { key: 'unipile_webhook_id' },
          update: { value: newWebhook.id },
          create: { key: 'unipile_webhook_id', value: newWebhook.id }
        });
        if (newWebhook.secret) {
          await prisma.systemSetting.upsert({
            where: { key: 'unipile_webhook_secret' },
            update: { value: newWebhook.secret },
            create: { key: 'unipile_webhook_secret', value: newWebhook.secret }
          });
        }
        console.log('[Unipile Webhook Init] Webhook successfully registered and cached.');
      }
    } catch (error: any) {
      console.error('[Unipile Webhook Init] Failed to run auto-registration:', error.message);
    }
  }

  // ---------------------------------------------------------------------------
  // Account Management — now using SDK methods instead of raw fetch
  // ---------------------------------------------------------------------------

  /**
   * Links a cookie session (Custom Auth Intent) for a LinkedIn account using
   * the Unipile SDK's customAuth.startAuthIntent — identical to Skoop's pattern.
   */
  static async startLinkedInAuthIntent(params: {
    liAt: string;
    userAgent: string;
    liA?: string;
    country?: string;
    ip?: string;
    accountType?: 'classic' | 'sales_navigator' | 'recruiter';
  }) {
    const { customAuth } = this.getClient();

    const products: Array<'classic' | 'company' | 'sales_navigator' | 'recruiter'> = ['classic', 'company'];
    if (params.accountType === 'sales_navigator') {
      products.push('sales_navigator');
    } else if (params.accountType === 'recruiter') {
      products.push('recruiter');
    }

    const response: any = await customAuth.startAuthIntent({
      body: {
        provider: 'linkedin',
        credentials: {
          access_token: params.liAt,
          user_agent: params.userAgent,
          ...(params.liA && { premium_access_token: params.liA }),
        },
        config: {
          auto_proxy_config: {
            ...(params.ip && { ip: params.ip }),
            ...(params.country && { country: params.country }),
          },
          products,
        },
      },
    });

    const accountId = response?.id;
    if (!accountId) {
      throw new Error('Unipile did not return a valid account ID.');
    }

    return { id: accountId as string };
  }

  /**
   * Fetches account details via the Unipile SDK to get name / username / metadata.
   */
  static async getLinkedInProfile(unipileAccountId: string) {
    const { accounts } = this.getClient();

    try {
      const response: any = await accounts.getAccount({
        path: { account_id: unipileAccountId },
      });

      return response as {
        name?: string;
        profile_picture_url?: string;
        username?: string;
        id?: string;
      } | null;
    } catch (err: unknown) {
      const errStr = err instanceof Error ? err.message : String(err);
      console.warn(`Unipile account details fetch failed: ${sanitizeLogErrorMessage(errStr)}`);
      return null;
    }
  }

  /**
   * Deletes / revokes an account connection via the Unipile SDK.
   */
  static async deleteLinkedInAccount(unipileAccountId: string) {
    const { accounts } = this.getClient();

    return accounts.removeAccount({
      path: { account_id: unipileAccountId },
    });
  }

  // ---------------------------------------------------------------------------
  // Extended LinkedIn Drip Campaign & Outreach SDK-based Service Operations
  // ---------------------------------------------------------------------------

  static async getAccounts() {
    const { accounts } = this.getClient();
    return accounts.listAccounts();
  }

  static async getLinkedinProfileData(accountId: string, identifier: string, query = {}) {
    const { users } = this.getClient();
    return users.getUserProfile({
      path: {
        account_id: accountId,
        user_id: identifier,
      },
      query,
    });
  }

  private static async getInboxes(accountId: string) {
    const { messaging } = this.getClient();
    const response = await messaging.getInboxesList({
      path: { account_id: accountId },
    });
    return (response as any)?.data || [];
  }

  private static async getLinkedInInboxId(accountId: string) {
    try {
      const inboxes = await this.getInboxes(accountId);
      const classicInbox = inboxes.find(
        (ib: any) => ib.id === 'CLASSIC_PRIMARY' || ib.id?.includes('CLASSIC'),
      );
      return classicInbox ? classicInbox.id : 'CLASSIC_PRIMARY';
    } catch {
      return 'CLASSIC_PRIMARY';
    }
  }

  private static async getLinkedInSalesNavInboxId(accountId: string) {
    try {
      const inboxes = await this.getInboxes(accountId);
      const navInbox = inboxes.find((ib: any) => ib.id?.includes('SALES_NAVIGATOR'));
      return navInbox ? navInbox.id : 'SALES_NAVIGATOR';
    } catch {
      return 'SALES_NAVIGATOR';
    }
  }

  static async sendMessage(params: {
    accountId: string;
    profileUrl: string;
    text: string;
    chatId?: string;
    providerId?: string;
  }) {
    const { messaging } = this.getClient();
    const targetChatId = params.chatId;
    let targetProviderId = params.providerId;

    if (targetChatId) {
      try {
        const response = await messaging.sendMessage({
          path: {
            account_id: params.accountId,
            chat_id: targetChatId,
          },
          body: { text: params.text },
        });
        return {
          success: true,
          data: response,
          chat_id: targetChatId,
          provider_id: targetProviderId,
          method: 'existing_chat',
        };
      } catch {
        // Stale chat ID — fall through to start a new chat
      }
    }

    if (!targetProviderId) {
      const cleanUrl = params.profileUrl.replace(/\/$/, '');
      const profileSlug = cleanUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const accountInfo = await this.getLinkedinProfileData(params.accountId, profileSlug);
      targetProviderId = (accountInfo as any)?.id;
    }

    if (!targetProviderId) {
      throw new Error('Could not resolve LinkedIn provider_id (URN).');
    }

    const inboxId = await this.getLinkedInInboxId(params.accountId);
    const response: any = await messaging.startChatFromInbox({
      path: {
        account_id: params.accountId,
        inbox_id: inboxId,
      },
      body: {
        users_ids: [targetProviderId],
        text: params.text,
        specifics: {
          linkedin: { classic: {} },
        },
      },
    });

    return {
      success: true,
      data: response,
      chat_id: response.chat_id,
      provider_id: targetProviderId,
      method: 'new_or_resolved_chat',
    };
  }

  static async sendInMail(params: {
    accountId: string;
    profileUrl: string;
    subject?: string;
    text: string;
    providerId?: string;
  }) {
    const { messaging } = this.getClient();
    let targetProviderId = params.providerId;

    if (!targetProviderId) {
      const cleanUrl = params.profileUrl.replace(/\/$/, '');
      const profileSlug = cleanUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const accountInfo = await this.getLinkedinProfileData(params.accountId, profileSlug);
      targetProviderId = (accountInfo as any)?.id;
    }

    if (!targetProviderId) {
      throw new Error('Could not resolve LinkedIn provider_id (URN).');
    }

    const inboxes = await this.getInboxes(params.accountId);
    const salesNavInbox = inboxes.find((ib: any) => ib.id?.includes('SALES_NAVIGATOR'));
    const recruiterInbox = inboxes.find((ib: any) => ib.id?.includes('RECRUITER'));

    let inboxId: string;
    let specifics: object;

    if (salesNavInbox) {
      inboxId = salesNavInbox.id;
      specifics = {
        linkedin: {
          sales_navigator: { subject: params.subject || '' },
        },
      };
    } else if (recruiterInbox) {
      inboxId = recruiterInbox.id;
      specifics = {
        linkedin: {
          recruiter: { subject: params.subject || '', signature: '' },
        },
      };
    } else {
      inboxId = await this.getLinkedInInboxId(params.accountId);
      specifics = {
        linkedin: {
          classic: { inmail: true },
        },
      };
    }

    const response: any = await messaging.startChatFromInbox({
      path: {
        account_id: params.accountId,
        inbox_id: inboxId,
      },
      body: {
        users_ids: [targetProviderId],
        text: params.text,
        specifics,
      },
    });

    return {
      success: true,
      data: response,
      chat_id: response.chat_id,
      provider_id: targetProviderId,
      method: 'inmail',
    };
  }

  static async sendSalesNavMessage(params: {
    accountId: string;
    profileUrl: string;
    subject?: string;
    text: string;
    providerId?: string;
  }) {
    const { messaging } = this.getClient();
    let targetProviderId = params.providerId;

    if (!targetProviderId) {
      const cleanUrl = params.profileUrl.replace(/\/$/, '');
      const profileSlug = cleanUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const accountInfo = await this.getLinkedinProfileData(params.accountId, profileSlug);
      targetProviderId = (accountInfo as any)?.id;
    }

    if (!targetProviderId) {
      throw new Error('Could not resolve LinkedIn provider_id (URN).');
    }

    let msgSubject = params.subject;
    if (!msgSubject && params.text) {
      const cleanText = params.text.replace(/<[^>]*>/g, '').trim();
      msgSubject = cleanText.substring(0, 35) + (cleanText.length > 35 ? '...' : '');
    }
    if (!msgSubject) {
      msgSubject = 'Hello';
    }

    const inboxId = await this.getLinkedInSalesNavInboxId(params.accountId);
    const response: any = await messaging.startChatFromInbox({
      path: {
        account_id: params.accountId,
        inbox_id: inboxId,
      },
      body: {
        users_ids: [targetProviderId],
        text: params.text,
        specifics: {
          linkedin: {
            sales_navigator: { subject: msgSubject },
          },
        },
      },
    });

    return {
      success: true,
      data: response,
      chat_id: response.chat_id,
      provider_id: targetProviderId,
      method: 'sales_nav_message',
    };
  }

  static async sendInvitation(params: {
    accountId: string;
    profileUrl: string;
    message?: string;
    providerId?: string;
  }) {
    const { users } = this.getClient();
    let targetProviderId = params.providerId;
    if (!targetProviderId) {
      const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const profileData = await this.getLinkedinProfileData(params.accountId, profileSlug);
      targetProviderId = (profileData as any)?.id;
    }

    if (!targetProviderId) {
      throw new Error('Could not resolve LinkedIn provider_id for invitation.');
    }

    const response = await users.createRelationRequest({
      path: { account_id: params.accountId },
      body: {
        user_id: targetProviderId,
        message: params.message,
      },
    });

    return { success: true, data: response };
  }

  static async isFirstDegreeConnection(accountId: string, profileUrl: string) {
    try {
      const profileSlug = profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const profile: any = await this.getLinkedinProfileData(accountId, profileSlug);
      return (
        profile?.specifics?.network_distance === 'FIRST_DEGREE' ||
        profile?.network_distance === 'FIRST_DEGREE' ||
        profile?.degree === 1
      );
    } catch {
      return false;
    }
  }

  static async followProfile(params: {
    accountId: string;
    profileUrl: string;
    providerId?: string;
  }) {
    const { users } = this.getClient();
    let targetProviderId = params.providerId;
    if (!targetProviderId) {
      const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
      const profileData = await this.getLinkedinProfileData(params.accountId, profileSlug);
      targetProviderId = (profileData as any)?.id;
    }

    if (!targetProviderId) {
      throw new Error('Could not resolve LinkedIn provider_id for follow.');
    }

    const response = await users.followUser({
      path: {
        account_id: params.accountId,
        user_id: targetProviderId,
      },
    });

    return { success: true, data: response };
  }

  static async visitProfile(params: { accountId: string; profileUrl: string }) {
    const { users } = this.getClient();
    const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
    const profileData: any = await this.getLinkedinProfileData(params.accountId, profileSlug);
    const visitToken = profileData?.specifics?.notify_visit_token;

    if (!visitToken) {
      throw new Error('Could not resolve LinkedIn notify_visit_token to visit profile.');
    }

    const response = await users.visitUserProfile({
      path: { account_id: params.accountId },
      query: { token: visitToken },
    });

    return { success: true, data: response };
  }

  static async getRecentPost(params: { accountId: string; providerId: string }) {
    const { users } = this.getClient();
    const response: any = await users.getPostsList({
      path: {
        account_id: params.accountId,
        user_id: params.providerId,
      },
    });
    const posts = response?.data || [];
    return posts.length > 0 ? posts[0] : null;
  }

  static async reactToPost(params: {
    accountId: string;
    postId: string;
    reactionType: string;
  }) {
    const { posts } = this.getClient();
    const mapping: Record<string, string> = {
      LIKE: 'linkedin_like',
      PRAISE: 'linkedin_celebrate',
      APPRECIATION: 'linkedin_support',
      EMPATHY: 'linkedin_love',
      INTEREST: 'linkedin_insightful',
      ENTERTAINMENT: 'linkedin_funny',
    };
    const reactionValue =
      mapping[String(params.reactionType).toUpperCase()] || params.reactionType || 'linkedin_like';

    const response = await posts.addPostReaction({
      path: {
        account_id: params.accountId,
        post_id: params.postId,
      },
      body: { reaction: reactionValue },
    });
    return { success: true, data: response };
  }

  static async commentOnPost(params: { accountId: string; postId: string; text: string }) {
    const { posts } = this.getClient();
    const response = await posts.addPostComment({
      path: {
        account_id: params.accountId,
        post_id: params.postId,
      },
      body: { text: params.text },
    });
    return { success: true, data: response };
  }

  static async endorseSkill(params: {
    accountId: string;
    memberId: string;
    skillId: string;
  }) {
    const { linkedin } = this.getClient();
    const response = await linkedin.endorseClassicMemberSkill({
      path: {
        account_id: params.accountId,
        member_id: params.memberId,
      },
      body: { skill_id: String(params.skillId) },
    });
    return { success: true, data: response };
  }

  static async withdrawInvitation(params: { accountId: string; providerId: string }) {
    const { users } = this.getClient();
    const listResponse: any = await users.getRelationRequestsList({
      path: { account_id: params.accountId },
      query: { type: 'sent' },
    });

    const requests = listResponse?.data || [];
    const pendingRequest = requests.find((r: any) => r.user?.id === params.providerId);

    if (!pendingRequest) {
      return {
        success: false,
        error: new Error('No pending sent invitation found for this contact.'),
      };
    }

    const response = await users.cancelRelationRequest({
      path: {
        account_id: params.accountId,
        request_id: pendingRequest.id,
      },
    });
    return { success: true, data: response };
  }

  static async performClassicSearchFromUrl(params: { accountId: string; url: string; query?: { limit?: number; offset?: number } }) {
    const { linkedin } = this.getClient();
    return linkedin.performClassicSearchFromUrl({
      path: { account_id: params.accountId },
      body: { url: params.url },
      query: params.query,
    });
  }

  static async performSalesSearchFromUrl(params: { accountId: string; url: string; query?: { limit?: number; offset?: number } }) {
    const { linkedin } = this.getClient();
    return linkedin.performSalesSearchFromUrl({
      path: { account_id: params.accountId },
      body: { url: params.url },
      query: params.query,
    });
  }

  static async performRecruiterSearchFromUrl(params: { accountId: string; url: string; query?: { limit?: number; cursor?: string } }) {
    const { linkedin } = this.getClient();
    return linkedin.performRecruiterSearchFromUrl({
      path: { account_id: params.accountId },
      body: { url: params.url },
      query: params.query,
    });
  }

  static async getUserRelations(params: { accountId: string; userId: string; query?: { limit?: number; cursor?: string } }) {
    const { users } = this.getClient();
    return users.getUserRelations({
      path: { account_id: params.accountId, user_id: params.userId },
      query: params.query,
    });
  }

  static async proxyRequest(params: { accountId: string; method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; url: string }) {
    const { linkedin } = this.getClient();
    return linkedin.proxyRequest({
      path: { account_id: params.accountId },
      body: {
        method: params.method,
        url: params.url,
      },
    });
  }

  static async getPostCommentsList(params: { accountId: string; postId: string; query?: { limit?: number; cursor?: string } }) {
    const { posts } = this.getClient();
    return posts.getPostCommentsList({
      path: { account_id: params.accountId, post_id: params.postId },
      query: params.query,
    });
  }

  /**
   * Syncs Unipile account statuses against locally stored LinkedIn accounts.
   * Uses a lazy import to avoid circular dependency with CampaignModel.
   */
  static async syncAccountStatuses() {
    try {
      const response: any = await this.getAccounts();
      const unipileAccounts = response?.data || [];

      // Lazy import to prevent circular module dependency
      const { CampaignModel } = await import('../models/campaign.model');
      const localAccounts = await CampaignModel.getLocalLinkedInAccounts();

      for (const localAcc of localAccounts) {
        if (!localAcc.unipileAccountId) continue;

        const unipileAcc = unipileAccounts.find(
          (a: any) => a.id === localAcc.unipileAccountId,
        );
        const newStatus =
          unipileAcc && unipileAcc.status === 'running' ? 'connected' : 'disconnected';

        await CampaignModel.updateLinkedInAccountStatus(localAcc.unipileAccountId, newStatus);
      }
    } catch (error: any) {
      console.error('[Unipile] Account status sync failed:', sanitizeLogErrorMessage(error?.message || String(error)));
    }
  }

  static async startCustomLinkedInAuthIntent(params: {
    username: string;
    password?: string;
    proxyCountry?: string;
    userAgent: string;
    accountType?: 'classic' | 'sales_navigator' | 'recruiter';
  }) {
    const { username, password, proxyCountry, userAgent, accountType } = params;

    // Dynamically build products scope based on user selection
    const products: Array<'classic' | 'company' | 'sales_navigator' | 'recruiter'> = ['classic', 'company'];
    if (accountType === 'sales_navigator') {
      products.push('sales_navigator');
    } else if (accountType === 'recruiter') {
      products.push('recruiter');
    }

    const unipileClient = this.getClient();
    return unipileClient.customAuth.startAuthIntent({
      body: {
        provider: 'linkedin',
        credentials: {
          username,
          password: password || '',
          user_agent: userAgent,
        },
        config: {
          auto_proxy_config: {
            ...(proxyCountry && { country: proxyCountry }),
          },
          products,
        },
      },
    });
  }

  static async solveLinkedInCheckpoint(params: {
    unipileIntentId: string;
    code: string;
  }) {
    const { unipileIntentId, code } = params;
    const unipileClient = this.getClient();
    return unipileClient.customAuth.solveCheckpoint({
      body: {
        intent_id: unipileIntentId,
        code,
      },
    });
  }
}
