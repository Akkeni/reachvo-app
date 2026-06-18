import { describe, it, expect, vi } from 'vitest';
import { POST as HookGeneratorPOST } from './route';

vi.mock('server-only', () => ({}));

describe('Hook Generator API Endpoint', () => {
  it('returns 400 for invalid request payload (missing / invalid fields)', async () => {
    const token = process.env.API_SECRET_TOKEN || 'reachvo_api_token_secure_9a8b7c6d5e';
    const req = new Request('http://localhost/api/hook-generator/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        topic: 'A', // Too short (min 3)
        targetAudience: '', // Too short
        linkedinUrl: 'not-a-url',
      })
    });

    const res = await HookGeneratorPOST(req);
    expect(res.status).toBe(400);
    
    const body = await res.json();
    expect(body.error).toBeDefined();
    expect(JSON.stringify(body.error)).toContain('Invalid LinkedIn profile URL format');
  });
});
