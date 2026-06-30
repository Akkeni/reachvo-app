import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { CampaignController } from '@/backend/controllers/campaign.controller';
import { CampaignModel } from '@/backend/models/campaign.model';

// GET Handlers
export const GET = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. GET /api/campaigns/steps/types
  if (path[0] === 'steps' && path[1] === 'types') {
    return CampaignController.getCampaignStepTypes();
  }

  // 2. GET /api/campaigns/folders
  if (path[0] === 'folders') {
    return CampaignController.getCampaignFolders(workspaceId, userId);
  }

  // 3. GET /api/campaigns/tags
  if (path[0] === 'tags') {
    return CampaignController.getCampaignTags(workspaceId, userId);
  }

  // 4. GET /api/campaigns/recent-contacts
  if (path[0] === 'recent-contacts') {
    return CampaignController.getGlobalRecentContacts(workspaceId, userId);
  }

  // 5. GET /api/campaigns/schedules/all
  if (path[0] === 'schedules' && path[1] === 'all') {
    return CampaignController.getSchedules(workspaceId, userId);
  }

  // 5.1 GET /api/campaigns/stats/:channel
  if (path[0] === 'stats' && path.length === 2) {
    const url = new URL(request.url);
    const range = url.searchParams.get('range') || '7d';
    return CampaignController.getCampaignStatsAggregated(workspaceId, userId, { channel: path[1], range });
  }

  // 6. GET /api/campaigns/:id/steps
  if (path.length === 2 && path[1] === 'steps') {
    return CampaignController.getCampaignStepsForBuilder(workspaceId, path[0]);
  }

  // 7. GET /api/campaigns/:id/stats (kept for backwards compatibility if needed, otherwise maps to detail/stats depending on usage)
  if (path.length === 2 && path[1] === 'stats') {
    return CampaignController.getCampaignStats(workspaceId, path[0]);
  }

  // 7.1 GET /api/campaigns/:id/live
  if (path.length === 2 && path[1] === 'live') {
    return CampaignController.handleCampaignLiveStats(workspaceId, path[0], request) as any;
  }

  // 8. GET /api/campaigns/:id/timeline
  if (path.length === 2 && path[1] === 'timeline') {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const filter = url.searchParams.get('filter') || 'all';
    return CampaignController.getCampaignActivity(workspaceId, path[0], { page, limit, filter });
  }

  // 9. GET /api/campaigns/:id/recipients
  if (path.length === 2 && path[1] === 'recipients') {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const search = url.searchParams.get('search') || '';
    const status = url.searchParams.get('status') || undefined;
    const sort = url.searchParams.get('sort') || undefined;
    return CampaignController.getCampaignRecipients(workspaceId, path[0], { page, limit, search, status, sort });
  }

  // 9.1 GET /api/campaigns/:id/insights
  if (path.length === 2 && path[1] === 'insights') {
    const url = new URL(request.url);
    const range = url.searchParams.get('range') || '14d';
    return CampaignController.getCampaignInsights(workspaceId, path[0], { range });
  }

  // 10. GET /api/campaigns/:id
  if (path.length === 1) {
    const url = new URL(request.url);
    const recipientsPage = parseInt(url.searchParams.get('recipientsPage') || '1', 10);
    const recipientsLimit = parseInt(url.searchParams.get('recipientsLimit') || '50', 10);
    const timelineLimit = parseInt(url.searchParams.get('timelineLimit') || '50', 10);
    return CampaignController.getCampaignDetail(workspaceId, path[0], { recipientsPage, recipientsLimit, timelineLimit });
  }

  // 11. GET /api/campaigns/
  if (path.length === 0) {
    return CampaignController.getCampaigns(workspaceId, userId);
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// POST Handlers
export const POST = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  let body: any = {};
  try {
    if (request.headers.get('content-type')?.includes('application/json')) {
      body = await request.json();
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // 1. POST /api/campaigns/schedules
  if (path[0] === 'schedules' && path.length === 1) {
    return CampaignController.createSchedule(workspaceId, userId, body);
  }

  // 2. POST /api/campaigns/:id/save-sequence
  if (path.length === 2 && path[1] === 'save-sequence') {
    return CampaignController.saveCampaignSteps(workspaceId, path[0], body);
  }

  // 3. POST /api/campaigns/:id/assign-contacts
  if (path.length === 2 && path[1] === 'assign-contacts') {
    return CampaignController.assignContactsToCampaign(workspaceId, path[0], body);
  }

  // 4. POST /api/campaigns/:id/remove-contacts
  if (path.length === 2 && path[1] === 'remove-contacts') {
    return CampaignController.removeContactsFromCampaign(workspaceId, path[0], body);
  }

  // 5. POST /api/campaigns/:id/schedule
  if (path.length === 2 && path[1] === 'schedule') {
    return CampaignController.scheduleCampaign(workspaceId, path[0], body);
  }

  // 6. POST /api/campaigns/:id/tags
  if (path.length === 2 && path[1] === 'tags') {
    const parsed = z.object({ tagId: z.string().cuid() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await CampaignModel.mapTagToCampaign(path[0], parsed.data.tagId, workspaceId);
    return NextResponse.json({ success: true });
  }

  // 7. POST /api/campaigns/
  if (path.length === 0) {
    return CampaignController.createCampaign(workspaceId, userId, body);
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// PATCH Handlers
export const PATCH = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // 1. PATCH /api/campaigns/schedules/:id
  if (path[0] === 'schedules' && path.length === 2) {
    return CampaignController.updateSchedule(workspaceId, userId, path[1], body);
  }

  // 2. PATCH /api/campaigns/folders/:id
  if (path[0] === 'folders' && path.length === 2) {
    const parsed = z.object({ name: z.string().min(1) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await CampaignModel.updateFolder(path[1], workspaceId, parsed.data);
    return NextResponse.json({ success: true });
  }

  // 3. PATCH /api/campaigns/tags/:id
  if (path[0] === 'tags' && path.length === 2) {
    const parsed = z.object({ name: z.string().min(1) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
    await CampaignModel.updateTag(path[1], workspaceId, parsed.data);
    return NextResponse.json({ success: true });
  }

  // 4. PATCH /api/campaigns/:id
  if (path.length === 1) {
    return CampaignController.updateCampaign(workspaceId, path[0], body);
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// DELETE Handlers
export const DELETE = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. DELETE /api/campaigns/schedules/:id
  if (path[0] === 'schedules' && path.length === 2) {
    return CampaignController.deleteSchedule(workspaceId, userId, path[1]);
  }

  // 2. DELETE /api/campaigns/folders/:id
  if (path[0] === 'folders' && path.length === 2) {
    await CampaignModel.deleteFolder(path[1], workspaceId);
    return NextResponse.json({ success: true });
  }

  // 3. DELETE /api/campaigns/tags/:id
  if (path[0] === 'tags' && path.length === 2) {
    await CampaignModel.deleteTag(path[1], workspaceId);
    return NextResponse.json({ success: true });
  }

  // 4. DELETE /api/campaigns/:id/tags/:tagId
  if (path.length === 3 && path[1] === 'tags') {
    await CampaignModel.unmapTagFromCampaign(path[0], path[2], workspaceId);
    return NextResponse.json({ success: true });
  }

  // 5. DELETE /api/campaigns/:id
  if (path.length === 1) {
    return CampaignController.deleteCampaign(workspaceId, path[0]);
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});
