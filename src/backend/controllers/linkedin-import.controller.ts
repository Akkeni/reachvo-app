import { NextResponse } from 'next/server';
import { z } from 'zod';
import { UnipileService } from '@/backend/services/unipile.service';
import { ConnectionModel } from '@/backend/models/connection.model';
import { CrmModel } from '@/backend/models/crm.model';
import { CampaignModel } from '@/backend/models/campaign.model';

const LINKEDIN_URL_PREFIX = 'https://www.linkedin.com/in';

const SourceTypeEnum = z.enum([
  'search',
  'sales_nav',
  'recruiter',
  'network',
  'event',
  'group',
  'post',
  'urls'
]);

const CountLeadsSchema = z.object({
  source_type: SourceTypeEnum,
  url: z.string().optional().nullable()
});

const ImportLeadsSchema = z.object({
  source_type: SourceTypeEnum,
  url: z.string().optional().nullable(),
  limit: z.number().int().min(1).max(1000).default(1000),
  new_list_name: z.string().min(1).max(150).optional().nullable(),
  list_ids: z.array(z.string().cuid()).optional().default([]),
  campaign_id: z.string().cuid().optional().nullable(),
  filters: z.object({
    exclude_in_other_campaigns: z.boolean().default(false),
    require_open_profile: z.boolean().default(false),
    require_photo: z.boolean().default(false),
    min_connections_500: z.boolean().default(false),
    require_premium: z.boolean().default(false)
  }).default({
    exclude_in_other_campaigns: false,
    require_open_profile: false,
    require_photo: false,
    min_connections_500: false,
    require_premium: false
  })
});

const extractIdFromUrl = (url: string | null | undefined, type: string): string | null => {
  if (!url) return null;
  if (type === 'event') {
    const match = url.match(/\/events\/([0-9]+)/);
    return match ? match[1] : null;
  }
  if (type === 'group') {
    const match = url.match(/\/groups\/([0-9]+)/);
    return match ? match[1] : null;
  }
  if (type === 'post') {
    let postId = '';
    const urnMatch = url.match(/urn:li:activity:([0-9]+)/);
    if (urnMatch) postId = urnMatch[1];
    else {
      const idMatch = url.match(/activity-([0-9]+)/);
      if (idMatch) postId = idMatch[1];
      else {
        const digits = url.match(/([0-9]+)/);
        if (digits) postId = digits[1];
      }
    }
    return postId;
  }
  return null;
};

export class LinkedinImportController {
  static async countLinkedInLeads(workspaceId: string, userId: string, payload: unknown) {
    const parsed = CountLeadsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { source_type, url } = parsed.data;

    try {
      const account = await ConnectionModel.getConnectedLinkedInAccount(workspaceId, userId);
      if (!account || !account.unipileAccountId) {
        return NextResponse.json({ error: 'No connected LinkedIn account found.' }, { status: 400 });
      }

      const accountId = account.unipileAccountId;

      if (source_type === 'network') {
        const response: any = await UnipileService.getUserRelations({
          accountId,
          userId: 'me',
          query: { limit: 1 }
        });
        const total = response?.total_count || response?.data?.length || 0;
        return NextResponse.json({ count: total });
      }

      if (!url) {
        return NextResponse.json({ error: 'URL is required.' }, { status: 400 });
      }

      let total = 0;

      if (source_type === 'search') {
        const response: any = await UnipileService.performClassicSearchFromUrl({
          accountId,
          url,
          query: { limit: 1 }
        });
        total = response?.total_count || response?.data?.length || 0;
      } else if (source_type === 'sales_nav') {
        const response: any = await UnipileService.performSalesSearchFromUrl({
          accountId,
          url,
          query: { limit: 1 }
        });
        total = response?.total_count || response?.data?.length || 0;
      } else if (source_type === 'recruiter') {
        const response: any = await UnipileService.performRecruiterSearchFromUrl({
          accountId,
          url,
          query: { limit: 1 }
        });
        total = response?.total_count || response?.data?.length || 0;
      } else if (source_type === 'event') {
        const eventId = extractIdFromUrl(url, 'event');
        if (!eventId) {
          return NextResponse.json({ error: 'Invalid Event URL' }, { status: 400 });
        }
        const rawRes: any = await UnipileService.proxyRequest({
          accountId,
          method: 'GET',
          url: `identity/profiles/CURRENT_USER/eventAttendees?eventUrn=urn%3Ali%3Afs_event%3A${eventId}&count=1`
        });
        const data = rawRes?.body || rawRes;
        total = data?.paging?.total || data?.elements?.length || 0;
      } else if (source_type === 'group') {
        const groupId = extractIdFromUrl(url, 'group');
        if (!groupId) {
          return NextResponse.json({ error: 'Invalid Group URL' }, { status: 400 });
        }
        const rawRes: any = await UnipileService.proxyRequest({
          accountId,
          method: 'GET',
          url: `groups/memberships?groupId=${groupId}&state=MEMBER&count=1`
        });
        const data = rawRes?.body || rawRes;
        total = data?.paging?.total || data?.elements?.length || 0;
      } else if (source_type === 'post') {
        const postId = extractIdFromUrl(url, 'post');
        if (!postId) {
          return NextResponse.json({ error: 'Invalid Post URL' }, { status: 400 });
        }
        const response: any = await UnipileService.getPostCommentsList({
          accountId,
          postId,
          query: { limit: 1 }
        });
        total = response?.total_count || response?.data?.length || 0;
      } else if (source_type === 'urls') {
        const urls = url.split('\n').map(u => u.trim()).filter(Boolean);
        total = urls.length;
      }

      return NextResponse.json({ count: total });
    } catch (error: any) {
      console.error('[LinkedIn Count Error]:', error);
      return NextResponse.json({ error: 'Failed to fetch lead count.', details: error.message }, { status: 500 });
    }
  }

  static async importLinkedInLeads(workspaceId: string, userId: string, payload: unknown) {
    const parsed = ImportLeadsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { source_type, url, limit, filters, list_ids, new_list_name, campaign_id } = parsed.data;

    try {
      const account = await ConnectionModel.getConnectedLinkedInAccount(workspaceId, userId);
      if (!account || !account.unipileAccountId) {
        return NextResponse.json({ error: 'No connected LinkedIn account found.' }, { status: 400 });
      }

      if (source_type === 'sales_nav' && account.accountType !== 'sales_navigator') {
        return NextResponse.json({ error: 'Sales Navigator account is required for this source.' }, { status: 403 });
      }
      if (source_type === 'recruiter' && account.accountType !== 'recruiter') {
        return NextResponse.json({ error: 'LinkedIn Recruiter account is required for this source.' }, { status: 403 });
      }

      const accountId = account.unipileAccountId;
      const requestLimit = limit || 1000;
      const finalLimit = Math.min(requestLimit, 1000);

      let fetchedContacts: any[] = [];
      let offset = 0;
      let cursor: string | undefined = undefined;
      let hasMore = true;

      while (fetchedContacts.length < finalLimit && hasMore) {
        const chunkLimit = Math.min(100, finalLimit - fetchedContacts.length);
        let chunk: any[] = [];

        try {
          if (source_type === 'search' && url) {
            const res: any = await UnipileService.performClassicSearchFromUrl({
              accountId,
              url,
              query: { limit: chunkLimit, offset }
            });
            chunk = res?.data || [];
            hasMore = chunk.length > 0 && !!res?.next_cursor;
            offset += chunk.length;
          } else if (source_type === 'sales_nav' && url) {
            const res: any = await UnipileService.performSalesSearchFromUrl({
              accountId,
              url,
              query: { limit: chunkLimit, offset }
            });
            chunk = res?.data || [];
            hasMore = chunk.length > 0 && !!res?.next_cursor;
            offset += chunk.length;
          } else if (source_type === 'recruiter' && url) {
            const res: any = await UnipileService.performRecruiterSearchFromUrl({
              accountId,
              url,
              query: { limit: chunkLimit, cursor }
            });
            chunk = res?.data || [];
            cursor = res?.next_cursor;
            hasMore = chunk.length > 0 && !!cursor;
          } else if (source_type === 'network') {
            const res: any = await UnipileService.getUserRelations({
              accountId,
              userId: 'me',
              query: { limit: chunkLimit, cursor }
            });
            chunk = (res?.data || []).map((item: any) => ({
              id: item.user?.id,
              display_name: item.user?.display_name,
              profile_url: item.user?.profile_url,
              public_picture_url: item.user?.public_picture_url,
              headline: item.user?.description || '',
              network_distance: 'FIRST_DEGREE',
              is_premium: item.user?.specifics?.is_premium || false,
              is_open_profile: item.user?.specifics?.is_open_profile || false,
              relations_count: item.user?.relations_count || 0
            }));
            cursor = res?.next_cursor;
            hasMore = chunk.length > 0 && !!cursor;
          } else if (source_type === 'event' && url) {
            const eventId = extractIdFromUrl(url, 'event');
            if (!eventId) {
              hasMore = false;
              break;
            }
            const rawRes: any = await UnipileService.proxyRequest({
              accountId,
              method: 'GET',
              url: `identity/profiles/CURRENT_USER/eventAttendees?eventUrn=urn%3Ali%3Afs_event%3A${eventId}&count=${chunkLimit}&start=${offset}`
            });
            const data = rawRes?.body || rawRes;
            const elements = data?.elements || [];
            chunk = elements.map((item: any) => {
              const profile = item.attendeeProfile || {};
              const firstName = profile.firstName || '';
              const lastName = profile.lastName || '';
              const display_name = `${firstName} ${lastName}`.trim();
              const picData = profile.picture?.['com.linkedin.common.VectorImage'];
              let public_picture_url = '';
              if (picData && picData.rootUrl && picData.artifacts?.length) {
                public_picture_url = picData.rootUrl + picData.artifacts[picData.artifacts.length - 1].fileIdentifyingUrlPathSegment;
              }
              return {
                id: profile.objectUrn || profile.entityUrn,
                display_name,
                profile_url: profile.publicIdentifier ? `${LINKEDIN_URL_PREFIX}/${profile.publicIdentifier}` : '',
                public_picture_url,
                headline: profile.headline || '',
                network_distance: 'OUT_OF_NETWORK',
                is_premium: false,
                is_open_profile: false,
                relations_count: 0
              };
            });
            hasMore = chunk.length > 0 && elements.length === chunkLimit;
            offset += elements.length;
          } else if (source_type === 'group' && url) {
            const groupId = extractIdFromUrl(url, 'group');
            if (!groupId) {
              hasMore = false;
              break;
            }
            const rawRes: any = await UnipileService.proxyRequest({
              accountId,
              method: 'GET',
              url: `groups/memberships?groupId=${groupId}&state=MEMBER&count=${chunkLimit}&start=${offset}`
            });
            const data = rawRes?.body || rawRes;
            const elements = data?.elements || [];
            chunk = elements.map((item: any) => {
              const profile = item.profile || {};
              const firstName = profile.firstName || '';
              const lastName = profile.lastName || '';
              const display_name = `${firstName} ${lastName}`.trim();
              const picData = profile.picture?.['com.linkedin.common.VectorImage'];
              let public_picture_url = '';
              if (picData && picData.rootUrl && picData.artifacts?.length) {
                public_picture_url = picData.rootUrl + picData.artifacts[picData.artifacts.length - 1].fileIdentifyingUrlPathSegment;
              }
              return {
                id: profile.entityUrn,
                display_name,
                profile_url: profile.publicIdentifier ? `${LINKEDIN_URL_PREFIX}/${profile.publicIdentifier}` : '',
                public_picture_url,
                headline: profile.headline || '',
                network_distance: 'OUT_OF_NETWORK',
                is_premium: false,
                is_open_profile: false,
                relations_count: 0
              };
            });
            hasMore = chunk.length > 0 && elements.length === chunkLimit;
            offset += elements.length;
          } else if (source_type === 'post' && url) {
            const postId = extractIdFromUrl(url, 'post');
            if (!postId) {
              hasMore = false;
              break;
            }
            const res: any = await UnipileService.getPostCommentsList({
              accountId,
              postId,
              query: { limit: chunkLimit, cursor }
            });
            chunk = (res?.data || []).map((item: any) => ({
              id: item.author?.id,
              display_name: item.author?.display_name,
              profile_url: item.author?.profile_url,
              public_picture_url: item.author?.public_picture_url,
              headline: item.author?.description || '',
              network_distance: 'OUT_OF_NETWORK',
              is_premium: false,
              is_open_profile: false,
              relations_count: 0
            }));
            cursor = res?.next_cursor;
            hasMore = chunk.length > 0 && !!cursor;
          } else if (source_type === 'urls' && url) {
            const urls = url.split('\n').map(u => u.trim()).filter(Boolean);
            const urlsToFetch = urls.slice(offset, offset + chunkLimit);
            for (const u of urlsToFetch) {
              try {
                const slug = u.split('/in/').pop()?.replace(/\/$/, '');
                if (slug) {
                  const profile: any = await UnipileService.getLinkedinProfileData(accountId, slug);
                  if (profile) {
                    chunk.push({
                      id: profile.id,
                      display_name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.display_name,
                      profile_url: u,
                      public_picture_url: profile.profile_picture_url || profile.image,
                      headline: profile.headline || '',
                      network_distance: profile.network_distance || 'OUT_OF_NETWORK',
                      is_premium: profile.specifics?.is_premium || false,
                      is_open_profile: profile.specifics?.is_open_profile || false,
                      relations_count: profile.relations_count || profile.connections_count || 0
                    });
                  }
                }
              } catch (err: any) {
                console.error(`Failed to fetch pasted URL ${u}:`, err.message);
              }
            }
            hasMore = (offset + chunkLimit) < urls.length;
            offset += chunkLimit;
          }
        } catch (loopErr: any) {
          console.error('Error fetching leads chunk:', loopErr.message);
          hasMore = false;
        }

        if (!chunk.length) break;
        fetchedContacts.push(...chunk);
      }

      fetchedContacts = fetchedContacts.slice(0, finalLimit);

      // ─── Filter step ────────────────────────────────────────────────────────
      // 1. Filter out contacts without a LinkedIn URL (required field)
      let candidates = fetchedContacts.filter(lead => !!lead.profile_url);

      // 2. Apply in-memory filters that don't need a DB query
      if (filters?.require_open_profile) {
        candidates = candidates.filter(lead => lead.is_open_profile === true);
      }
      if (filters?.require_photo) {
        candidates = candidates.filter(lead => !!lead.public_picture_url);
      }
      if (filters?.min_connections_500) {
        candidates = candidates.filter(lead => (lead.relations_count ?? 0) >= 500);
      }
      if (filters?.require_premium) {
        candidates = candidates.filter(lead => lead.is_premium === true);
      }

      // 3. Pre-fetch campaign exclusions in a SINGLE query (replaces N individual checks)
      if (filters?.exclude_in_other_campaigns && candidates.length > 0) {
        const allUrls = candidates.map(l => l.profile_url as string);
        const alreadyInCampaign = await CampaignModel.bulkCheckContactsInCampaigns(workspaceId, allUrls);
        candidates = candidates.filter(lead => !alreadyInCampaign.has(lead.profile_url));
      }

      // ─── Resolve lists ───────────────────────────────────────────────────────
      const listIds = [...list_ids];
      if (new_list_name) {
        const listId = await CrmModel.resolveContactList({
          workspaceId,
          userId,
          newListName: new_list_name
        });
        listIds.push(listId);
      }

      // ─── Bulk upsert ─────────────────────────────────────────────────────────
      // Single findMany + one createMany + parallel updates (not N×3 serial queries)
      const contactsToUpsert = candidates.map(lead => {
        const display_name = lead.display_name || 'LinkedIn User';
        const parts = display_name.split(' ');
        return {
          firstName: parts[0] || 'LinkedIn',
          lastName: parts.slice(1).join(' ') || null,
          linkedinUrl: lead.profile_url as string,
          headline: lead.headline || null,
          avatarUrl: lead.public_picture_url || null,
          unipileProviderId: lead.id || null,
          linkedinConnectionStatus: lead.network_distance === 'FIRST_DEGREE' ? 'connected' : 'not_connected',
        };
      });

      const upsertResults = await CrmModel.bulkUpsertLinkedInContacts({
        workspaceId,
        userId,
        contacts: contactsToUpsert
      });

      const upsertedContactIds = upsertResults.map(r => r.contactId);
      const importedCount = upsertResults.length;
      const skippedCount = fetchedContacts.length - candidates.length;

      const importedContacts = upsertResults.map((r, i) => {
        const c = contactsToUpsert[i];
        return {
          id: r.contactId,
          name: `${c.firstName} ${c.lastName || ''}`.trim(),
          title: 'Prospect',
          company: 'Unknown',
          linkedinUrl: r.linkedinUrl
        };
      });

      // ─── Bulk link to lists (single createMany) ───────────────────────────
      if (listIds.length > 0 && upsertedContactIds.length > 0) {
        await CrmModel.bulkLinkContactsToLists({
          workspaceId,
          contactIds: upsertedContactIds,
          listIds
        });
      }

      // ─── Assign to campaign ───────────────────────────────────────────────
      if (campaign_id && upsertedContactIds.length > 0) {
        try {
          await CampaignModel.assignContactsToCampaign(campaign_id, upsertedContactIds, workspaceId);
        } catch (campErr: any) {
          console.error(`Failed to assign contacts to campaign ${campaign_id}:`, campErr.message);
        }
      }

      return NextResponse.json({
        success: true,
        imported: importedCount,
        skipped: skippedCount,
        contacts: importedContacts,
        errors: []
      });
    } catch (error: any) {
      console.error('[LinkedIn Import Error]:', error);
      return NextResponse.json({ error: 'Import process failed.', details: error.message }, { status: 500 });
    }
  }
}
