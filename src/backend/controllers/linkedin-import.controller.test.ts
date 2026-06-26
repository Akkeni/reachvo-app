import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { LinkedinImportController } from './linkedin-import.controller';
import { ConnectionModel } from '@/backend/models/connection.model';
import { UnipileService } from '@/backend/services/unipile.service';
import { CrmModel } from '@/backend/models/crm.model';
import { CampaignModel } from '@/backend/models/campaign.model';
import { NextResponse } from 'next/server';

vi.mock('@/backend/models/connection.model', () => ({
  ConnectionModel: {
    getConnectedLinkedInAccount: vi.fn(),
  },
}));

vi.mock('@/backend/services/unipile.service', () => ({
  UnipileService: {
    getUserRelations: vi.fn(),
    performClassicSearchFromUrl: vi.fn(),
    performSalesSearchFromUrl: vi.fn(),
    performRecruiterSearchFromUrl: vi.fn(),
    proxyRequest: vi.fn(),
    getPostCommentsList: vi.fn(),
  },
}));

vi.mock('@/backend/models/crm.model', () => ({
  CrmModel: {
    resolveContactList: vi.fn(),
    upsertLinkedInContact: vi.fn(),
    linkContactToLists: vi.fn(),
  },
}));

vi.mock('@/backend/models/campaign.model', () => ({
  CampaignModel: {
    checkContactInCampaigns: vi.fn(),
  },
}));

describe('LinkedinImportController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('countLinkedInLeads', () => {
    it('returns 400 if validation fails', async () => {
      const response = await LinkedinImportController.countLinkedInLeads(workspaceId, userId, {
        source_type: 'invalid_source',
      });
      expect(response.status).toBe(400);
    });

    it('returns 400 if no connected LinkedIn account exists', async () => {
      (ConnectionModel.getConnectedLinkedInAccount as Mock).mockResolvedValue(null);

      const response = await LinkedinImportController.countLinkedInLeads(workspaceId, userId, {
        source_type: 'network',
      });
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBe('No connected LinkedIn account found.');
    });

    it('successfully counts network leads', async () => {
      (ConnectionModel.getConnectedLinkedInAccount as Mock).mockResolvedValue({
        unipileAccountId: 'uni_acc_123',
      });
      (UnipileService.getUserRelations as Mock).mockResolvedValue({
        total_count: 142,
      });

      const response = await LinkedinImportController.countLinkedInLeads(workspaceId, userId, {
        source_type: 'network',
      });
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.count).toBe(142);
      expect(UnipileService.getUserRelations).toHaveBeenCalledWith({
        accountId: 'uni_acc_123',
        userId: 'me',
        query: { limit: 1 },
      });
    });

    it('returns 400 for URLs source without a URL', async () => {
      (ConnectionModel.getConnectedLinkedInAccount as Mock).mockResolvedValue({
        unipileAccountId: 'uni_acc_123',
      });

      const response = await LinkedinImportController.countLinkedInLeads(workspaceId, userId, {
        source_type: 'search',
        url: null,
      });
      expect(response.status).toBe(400);
    });
  });

  describe('importLinkedInLeads', () => {
    it('returns 400 if validation fails', async () => {
      const response = await LinkedinImportController.importLinkedInLeads(workspaceId, userId, {
        source_type: 'network',
        limit: -5,
      });
      expect(response.status).toBe(400);
    });

    it('imports leads successfully and creates a list', async () => {
      (ConnectionModel.getConnectedLinkedInAccount as Mock).mockResolvedValue({
        unipileAccountId: 'uni_acc_123',
      });
      (UnipileService.getUserRelations as Mock).mockResolvedValue({
        data: [
          {
            user: {
              id: 'p_1',
              display_name: 'John Doe',
              profile_url: 'https://linkedin.com/in/johndoe',
              public_picture_url: null,
              description: 'CEO',
              specifics: {
                is_premium: false,
                is_open_profile: false,
              },
              relations_count: 50,
            }
          },
        ],
      });
      (CrmModel.resolveContactList as Mock).mockResolvedValue('list_id_999');
      (CrmModel.upsertLinkedInContact as Mock).mockResolvedValue({
        id: 'c_1',
        firstName: 'John',
        lastName: 'Doe',
        linkedinUrl: 'https://linkedin.com/in/johndoe',
        company: 'Acme Corp',
        title: 'CEO',
        workEmail: null,
      });

      const response = await LinkedinImportController.importLinkedInLeads(workspaceId, userId, {
        source_type: 'network',
        new_list_name: 'My New List',
        limit: 10,
        filters: {
          exclude_in_other_campaigns: false,
          require_open_profile: false,
          require_photo: false,
          min_connections_500: false,
          require_premium: false,
        },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.imported).toBe(1);
      expect(CrmModel.upsertLinkedInContact).toHaveBeenCalledWith({
        workspaceId,
        userId,
        contactData: {
          firstName: 'John',
          lastName: 'Doe',
          linkedinUrl: 'https://linkedin.com/in/johndoe',
          headline: 'CEO',
          avatarUrl: null,
          unipileProviderId: 'p_1',
          linkedinConnectionStatus: 'connected',
          isImported: true,
        },
      });
      expect(CrmModel.linkContactToLists).toHaveBeenCalledWith({
        workspaceId,
        contactId: 'c_1',
        listIds: ['list_id_999'],
      });
    });
  });
});
