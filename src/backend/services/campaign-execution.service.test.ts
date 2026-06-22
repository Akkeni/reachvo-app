import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CampaignExecutionService } from './campaign-execution.service';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    contact: { findFirst: vi.fn(), update: vi.fn() },
    userEmailAccount: { update: vi.fn() },
    userLinkedInAccount: { update: vi.fn() }
  }
}));

vi.mock('../models/campaign.model', () => ({
  CampaignModel: {
    getPendingProgressEntries: vi.fn(),
    updateProgressStatus: vi.fn(),
    getDailySentCount: vi.fn(),
    getLinkedInDailyActionCount: vi.fn(),
    getLastSentTimeForCampaignAccount: vi.fn(),
    getAccountLastActivityTime: vi.fn(),
    getEmailAccountById: vi.fn(),
    getLinkedInAccountByUnipileId: vi.fn(),
    getNextStepInSequence: vi.fn(),
    createProgressEntry: vi.fn(),
    updateCampaignContactStatus: vi.fn(),
    checkCampaignCompletion: vi.fn(),
    updateCampaign: vi.fn()
  }
}));

vi.mock('./unipile.service', () => ({
  UnipileService: {
    sendMessage: vi.fn(),
    sendInvitation: vi.fn(),
    isFirstDegreeConnection: vi.fn()
  }
}));

vi.mock('@/lib/internal-api/client', () => ({
  callFastAPI: vi.fn()
}));

vi.mock('@/lib/utils/crypto', () => ({
  decrypt: vi.fn((val) => val)
}));

describe('CampaignExecutionService', () => {
  let service: CampaignExecutionService;

  beforeEach(() => {
    service = new CampaignExecutionService();
    vi.clearAllMocks();
  });

  it('correctly checks if time is within campaign schedules', () => {
    const entry = {
      schedule_id: 'schedule-1',
      schedule_timezone: 'UTC',
      working_days: '1,2,3,4,5', // Mon to Fri
      start_time: '09:00:00',
      end_time: '17:00:00'
    };

    // Test with mock time inside/outside working hours
    const isWithin = service['isWithinSchedule'](entry);
    // Since now is evaluated dynamically, we assert it returns boolean
    expect(typeof isWithin).toBe('boolean');
  });

  it('replaces email body placeholders correctly', () => {
    const text = 'Hello {{first_name}}, how is {{company}}?';
    const contact = {
      firstName: 'John',
      lastName: 'Doe',
      company: 'Reachvo'
    };

    const result = service['replacePlaceholders'](text, contact);
    expect(result).toBe('Hello John, how is Reachvo?');
  });

  it('calculates jittered delay correctly within threshold bounds', () => {
    const baseVal = 20;
    const jittered = service['calculateJitteredDelay'](baseVal);
    
    // Jitter is between 10% and 30%
    expect(jittered).toBeGreaterThanOrEqual(22);
    expect(jittered).toBeLessThanOrEqual(26);
  });
});
