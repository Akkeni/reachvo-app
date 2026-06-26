import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CampaignController } from './campaign.controller';
import { CampaignModel } from '@/backend/models/campaign.model';

vi.mock('@/backend/models/campaign.model', () => ({
  CampaignModel: {
    getCampaignStepTypes: vi.fn(),
    getFolders: vi.fn(),
    getTags: vi.fn(),
    createFolder: vi.fn(),
    createCampaign: vi.fn(),
    createTag: vi.fn(),
    mapTagToCampaign: vi.fn(),
    getCampaigns: vi.fn(),
    saveCampaignSteps: vi.fn(),
    resumeCompletedCampaignContacts: vi.fn(),
    getCampaignSteps: vi.fn(),
    bulkCreateContacts: vi.fn(),
    assignContactsToCampaign: vi.fn(),
    removeContactsFromCampaign: vi.fn(),
    getCampaignRecipients: vi.fn(),
    getGlobalRecentContacts: vi.fn(),
    updateCampaign: vi.fn(),
    resetCampaignContactsStatus: vi.fn(),
    initializeProgressForCampaign: vi.fn(),
    getCampaignStats: vi.fn(),
    getCampaignTimeline: vi.fn(),
    deleteCampaign: vi.fn(),
    getSchedules: vi.fn(),
    createSchedule: vi.fn(),
    updateSchedule: vi.fn(),
    deleteSchedule: vi.fn(),
    updateProgressOpen: vi.fn(),
    pokeNextStepForContact: vi.fn(),
    updateProgressClick: vi.fn(),
    updateProgressUnsubscribe: vi.fn(),
  },
}));

describe('CampaignController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCampaignStepTypes', () => {
    it('returns step types successfully', async () => {
      const mockTypes = [{ id: 'type_1', typeName: 'email' }];
      (CampaignModel.getCampaignStepTypes as Mock).mockResolvedValue(mockTypes);

      const res = await CampaignController.getCampaignStepTypes();
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data).toEqual(mockTypes);
    });

    it('returns 500 when error is thrown', async () => {
      (CampaignModel.getCampaignStepTypes as Mock).mockRejectedValue(new Error('DB Failed'));
      const res = await CampaignController.getCampaignStepTypes();
      expect(res.status).toBe(500);
    });
  });

  describe('createCampaign', () => {
    it('returns 400 for empty campaign name', async () => {
      const res = await CampaignController.createCampaign(workspaceId, userId, {
        name: '',
      });
      expect(res.status).toBe(400);
    });

    it('creates campaign and maps tags successfully', async () => {
      (CampaignModel.createCampaign as Mock).mockResolvedValue({ id: 'camp_1', name: 'My Campaign' });
      (CampaignModel.createTag as Mock).mockResolvedValue({ id: 'tag_1', name: 'tagA' });

      const res = await CampaignController.createCampaign(workspaceId, userId, {
        name: 'My Campaign',
        tags: [{ name: 'tagA' }],
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data.id).toBe('camp_1');
      expect(CampaignModel.createCampaign).toHaveBeenCalledWith({
        workspaceId,
        userId,
        name: 'My Campaign',
        folderId: null,
      });
      expect(CampaignModel.createTag).toHaveBeenCalledWith({
        workspaceId,
        userId,
        name: 'tagA',
      });
      expect(CampaignModel.mapTagToCampaign).toHaveBeenCalledWith('camp_1', 'tag_1', workspaceId);
    });
  });

  describe('assignContactsToCampaign', () => {
    it('returns 400 if validation fails', async () => {
      const res = await CampaignController.assignContactsToCampaign(workspaceId, 'camp_1', {
        contacts: [{ name: 'John Doe', email: 'not-an-email' }],
      });
      expect(res.status).toBe(400);
    });

    it('successfully assigns contacts', async () => {
      (CampaignModel.bulkCreateContacts as Mock).mockResolvedValue(['c_123']);
      const res = await CampaignController.assignContactsToCampaign(workspaceId, 'camp_1', {
        contact_ids: [],
        contacts: [{ name: 'John Doe', email: 'john@doe.com' }],
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(CampaignModel.bulkCreateContacts).toHaveBeenCalledWith(workspaceId, [
        { name: 'John Doe', email: 'john@doe.com' },
      ]);
      expect(CampaignModel.assignContactsToCampaign).toHaveBeenCalledWith('camp_1', ['c_123'], workspaceId);
    });
  });

  describe('trackOpen', () => {
    it('tracks open status and returns a pixel GIF', async () => {
      const res = await CampaignController.trackOpen('progress_123');
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('image/gif');
      expect(CampaignModel.updateProgressOpen).toHaveBeenCalledWith('progress_123');
      expect(CampaignModel.pokeNextStepForContact).toHaveBeenCalledWith('progress_123');
    });
  });
});
