import { describe, it, expect, vi } from 'vitest';

// Mock the auth middleware to resolve a fake authenticated user context,
// allowing validation logic inside the controller to be tested directly.
vi.mock('@/lib/middleware/auth.middleware', () => ({
  withAuth: (handler: (req: Request, ctx: { workspaceId: string; userId: string; role: string; params: Record<string, string> }) => Promise<Response>) =>
    (request: Request) =>
      handler(request, {
        workspaceId: 'ws-test-123',
        userId: 'user-test-abc',
        role: 'member',
        params: {},
      }),
}));

vi.mock('server-only', () => ({}));

import { POST as HookGeneratorPOST } from './route';

describe('Hook Generator API Endpoint', () => {
  it('returns 400 for invalid request payload (missing / invalid fields)', async () => {
    const req = new Request('http://localhost/api/hook-generator/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: 'A',          // Too short (min 3)
        targetAudience: '',  // Too short (min 3)
        linkedinUrl: 'not-a-url',
      }),
    });

    const res = await HookGeneratorPOST(req);
    expect(res.status).toBe(400);

    const body = await res.json();
    expect(body.error).toBeDefined();
    expect(JSON.stringify(body.error)).toContain('Invalid LinkedIn profile URL format');
  });
});
