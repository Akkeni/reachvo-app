import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { CreatorController } from './creator.controller';
import { CreatorService } from '@/backend/services/creator.service';
import fs from 'fs/promises';
import { WORKSPACE_ID } from '@/lib/constants';

vi.mock('@/backend/services/creator.service', () => ({
  CreatorService: {
    seedCreators: vi.fn(),
  },
}));

vi.mock('fs/promises', () => ({
  default: {
    readFile: vi.fn(),
  },
}));

describe('Creator Seeding Controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('successfully parses and normalizes a CSV string payload', async () => {
    const csvContent = `Name,Category,Company,Estimated Followers,LinkedIn Profile URL
Justin Welsh,Other,One Person Business,820K (2026 est.),https://www.linkedin.com/in/justinwelsh
Ann Handley,Marketer,MarketingProfs,512K (Jun 2026),https://www.linkedin.com/in/annhandley
Chase Dimond,Marketer,eCom Email Marketer,456K (Apr 2026),https://www.linkedin.com/in/chasedimond`;

    (CreatorService.seedCreators as Mock).mockResolvedValue({ seeded: 3, duplicatesSkipped: 0 });

    const response = await CreatorController.handleSeedRequest(WORKSPACE_ID, { csv: csvContent });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toEqual({ seeded: 3, duplicatesSkipped: 0 });
    expect(CreatorService.seedCreators).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      creators: [
        { name: 'Justin Welsh', linkedinUrl: 'https://www.linkedin.com/in/justinwelsh', category: 'Other' },
        { name: 'Ann Handley', linkedinUrl: 'https://www.linkedin.com/in/annhandley', category: 'Marketer' },
        { name: 'Chase Dimond', linkedinUrl: 'https://www.linkedin.com/in/chasedimond', category: 'Marketer' },
      ],
    });
  });

  it('successfully reads and processes a CSV file from a path', async () => {
    const csvContent = `Name,LinkedIn Profile URL,Category
Alice File,https://www.linkedin.com/in/alicefile,Founder`;

    (fs.readFile as Mock).mockResolvedValue(csvContent);
    (CreatorService.seedCreators as Mock).mockResolvedValue({ seeded: 1, duplicatesSkipped: 0 });

    const response = await CreatorController.handleSeedRequest(WORKSPACE_ID, { filePath: 'storage/creators.csv' });
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(fs.readFile).toHaveBeenCalled();
    expect(data).toEqual({ seeded: 1, duplicatesSkipped: 0 });
  });

  it('rejects file paths outside the project workspace boundaries', async () => {
    const response = await CreatorController.handleSeedRequest(WORKSPACE_ID, { filePath: '../../etc/passwd' });
    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.error).toContain('Access denied');
  });

  it('rejects invalid URL in CSV values', async () => {
    const csvContent = `Name,LinkedIn Profile URL
Invalid URL Creator,not-a-url`;

    const response = await CreatorController.handleSeedRequest(WORKSPACE_ID, { csv: csvContent });
    expect(response.status).toBe(400);
  });
});
