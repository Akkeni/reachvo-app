import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { UnipileAuthIntentController } from './unipile-auth-intent.controller';
import { ConnectionService } from '@/backend/services/connection.service';
import { ConnectionModel } from '@/backend/models/connection.model';

vi.mock('@/backend/services/connection.service', () => ({
  ConnectionService: {
    startCustomLinkedInAuthIntent: vi.fn(),
    solveLinkedInCheckpoint: vi.fn(),
  },
}));

vi.mock('@/backend/models/connection.model', () => ({
  ConnectionModel: {
    findUnipileAuthIntentWithCheckpoints: vi.fn(),
  },
}));

describe('UnipileAuthIntentController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls startCustomLinkedInAuthIntent successfully', async () => {
    const mockResult = {
      success: true,
      intentId: 'local_intent_999',
      checkpoint: {
        id: 'local_checkpoint_888',
        type: 'CAPTCHA',
      },
    };
    (ConnectionService.startCustomLinkedInAuthIntent as Mock).mockResolvedValue(mockResult);

    const req = new Request('http://localhost/api/connections/linkedin/intent/start', {
      method: 'POST',
      body: JSON.stringify({
        username: 'test_user',
        password: 'test_password',
        proxyCountry: 'US',
      }),
    });

    const context = {
      workspaceId: 'workspace_123',
      userId: 'user_456',
      role: 'member' as any,
      params: {},
    };

    const response = await UnipileAuthIntentController.handleStartIntent(req, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.intentId).toBe('local_intent_999');
    expect(ConnectionService.startCustomLinkedInAuthIntent).toHaveBeenCalledWith({
      userId: 'user_456',
      workspaceId: 'workspace_123',
      username: 'test_user',
      password: 'test_password',
      proxyCountry: 'US',
      userAgent: expect.any(String),
    });
  });

  it('calls solveLinkedInCheckpoint successfully', async () => {
    const mockResult = {
      success: true,
      status: 'completed',
      accountId: 'db_acc_id',
    };
    (ConnectionService.solveLinkedInCheckpoint as Mock).mockResolvedValue(mockResult);

    const req = new Request('http://localhost/api/connections/linkedin/intent/solve', {
      method: 'POST',
      body: JSON.stringify({
        intentId: 'local_intent_999',
        code: '123456',
      }),
    });

    const context = {
      workspaceId: 'workspace_123',
      userId: 'user_456',
      role: 'member' as any,
      params: {},
    };

    const response = await UnipileAuthIntentController.handleSolveCheckpoint(req, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.status).toBe('completed');
    expect(ConnectionService.solveLinkedInCheckpoint).toHaveBeenCalledWith({
      userId: 'user_456',
      workspaceId: 'workspace_123',
      intentId: 'local_intent_999',
      code: '123456',
      userAgent: expect.any(String),
    });
  });

  it('calls handleGetIntentStatus successfully', async () => {
    const mockIntent = {
      id: 'local_intent_999',
      unipileIntentId: 'intent_123',
      status: 'pending',
      checkpoints: [
        {
          id: 'cp_1',
          type: 'OTP',
          status: 'pending',
        },
      ],
    };
    (ConnectionModel.findUnipileAuthIntentWithCheckpoints as Mock).mockResolvedValue(mockIntent);

    const req = new Request('http://localhost/api/connections/linkedin/intent/status?id=local_intent_999', {
      method: 'GET',
    });

    const context = {
      workspaceId: 'workspace_123',
      userId: 'user_456',
      role: 'member' as any,
      params: {},
    };

    const response = await UnipileAuthIntentController.handleGetIntentStatus(req, context);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.id).toBe('local_intent_999');
    expect(ConnectionModel.findUnipileAuthIntentWithCheckpoints).toHaveBeenCalledWith(
      'local_intent_999',
      'workspace_123'
    );
  });
});
