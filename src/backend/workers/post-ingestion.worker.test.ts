import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { prisma } from '@/lib/prisma';
import { processIngestionJob } from './post-ingestion.worker';
import { Job } from 'bullmq';

// Mock dependencies
vi.mock('@/lib/prisma', () => ({
  prisma: {
    monitoredCreator: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    creatorPost: {
      createMany: vi.fn(),
    },
    ingestionAuditLog: {
      create: vi.fn(),
    }
  }
}));

vi.mock('bullmq', () => ({
  Worker: vi.fn(),
}));

vi.mock('@/lib/queue/redis', () => ({
  getRedisConnection: vi.fn(() => ({})),
  createDedicatedRedisConnection: vi.fn(() => ({})),
}));

vi.mock('@/lib/queue/queues', () => ({
  postScoringQueue: {
    add: vi.fn(),
  }
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn(),
}));

interface IngestionJobData {
  workspaceId: string;
  creatorId: string;
}

describe('Post Ingestion Worker - Tenant Isolation & Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws an error if creator does not belong to workspace (Tenant Isolation)', async () => {
    (prisma.monitoredCreator.findFirst as Mock).mockResolvedValue(null);

    const jobMock = {
      id: 'job-1',
      data: {
        workspaceId: 'tenant-A',
        creatorId: 'creator-owned-by-tenant-B'
      }
    };

    await expect(processIngestionJob(jobMock as unknown as Job<IngestionJobData>)).rejects.toThrow(
      'Creator creator-owned-by-tenant-B not found in workspace tenant-A'
    );

    expect(prisma.ingestionAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          workspaceId: 'tenant-A',
          status: 'failed',
        })
      })
    );
  });
});

import { deriveCountryCode } from './lib/country-derivation';

describe('deriveCountryCode - Reliable Priority and US Fallback Prevention', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves country using OSM Nominatim geocoding first (high reliability)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ address: { country_code: 'it' } }]
    });
    vi.stubGlobal('fetch', fetchMock);

    const country = await deriveCountryCode('Rome, Latium, Italy');
    expect(country).toBe('IT');
    expect(fetchMock).toHaveBeenCalled();
  });

  it('falls back to static maps if Nominatim fails', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network error'));
    vi.stubGlobal('fetch', fetchMock);

    // Matches static display name "italy" -> "IT" or cities heuristic fallback
    const country = await deriveCountryCode('Florence, Italy');
    expect(country).toBe('IT');
  });

  it('only falls back to US locale if location explicitly contains US indicators or is empty', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', fetchMock);

    // 1. Location is empty, should accept US locale
    let country = await deriveCountryCode(null, { specifics: { default_locale: 'en_US' } });
    expect(country).toBe('US');

    // 2. Location is present and contains US indicator ("San Francisco"), should accept US locale
    country = await deriveCountryCode('San Francisco', { specifics: { default_locale: 'en_US' } });
    expect(country).toBe('US');

    // 3. Location is present ("Florence") but doesn't match US, should NOT fallback to US
    country = await deriveCountryCode('Florence', { specifics: { default_locale: 'en_US' } });
    expect(country).toBeNull();
  });

  it('correctly falls back to non-US locale even if location geocoding fails', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', fetchMock);

    // Fallback to CA locale when location doesn't geocode
    const country = await deriveCountryCode('Florence', { specifics: { default_locale: 'en_CA' } });
    expect(country).toBe('CA');
  });
});
