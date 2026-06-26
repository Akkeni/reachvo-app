import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CrmController } from './crm.controller';
import { CrmModel } from '@/backend/models/crm.model';

vi.mock('@/backend/models/crm.model', () => ({
  CrmModel: {
    createContactList: vi.fn(),
  },
}));

describe('CrmController', () => {
  const workspaceId = 'ws_123';
  const userId = 'usr_123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 if validation fails due to empty name', async () => {
    const response = await CrmController.createContactList(workspaceId, userId, {
      name: '',
      source: 'csv',
      contacts: [],
    });
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBeDefined();
  });

  it('returns 400 if contact email validation fails', async () => {
    const response = await CrmController.createContactList(workspaceId, userId, {
      name: 'Test List',
      source: 'csv',
      contacts: [
        {
          name: 'John Doe',
          email: 'not-an-email',
        },
      ],
    });
    expect(response.status).toBe(400);
  });

  it('creates contact list successfully when parameters are valid', async () => {
    const mockResult = {
      list: { id: 'list_123', name: 'Test List' },
      contactIds: ['c_1'],
      contacts: [{ id: 'c_1', name: 'John Doe' }],
    };
    (CrmModel.createContactList as Mock).mockResolvedValue(mockResult);

    const response = await CrmController.createContactList(workspaceId, userId, {
      name: 'Test List',
      source: 'csv',
      contacts: [
        {
          name: 'John Doe',
          email: 'john@acme.com',
          company: 'Acme',
          title: 'CEO',
          linkedinUrl: 'https://linkedin.com/in/johndoe',
        },
      ],
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data).toEqual(mockResult);
    expect(CrmModel.createContactList).toHaveBeenCalledWith({
      workspaceId,
      userId,
      name: 'Test List',
      contacts: [
        {
          name: 'John Doe',
          email: 'john@acme.com',
          company: 'Acme',
          title: 'CEO',
          linkedinUrl: 'https://linkedin.com/in/johndoe',
        },
      ],
    });
  });

  it('returns 500 if the model throws an error', async () => {
    (CrmModel.createContactList as Mock).mockRejectedValue(new Error('DB connection failed'));

    const response = await CrmController.createContactList(workspaceId, userId, {
      name: 'Test List',
      source: 'csv',
      contacts: [],
    });

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe('Failed to create contact list');
  });
});
