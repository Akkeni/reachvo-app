import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { WarmupController } from '@/backend/controllers/warmup.controller';

// GET Route Mapping
export const GET = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. GET /api/warmup/overview
  if (path[0] === 'overview') {
    return WarmupController.getOverview(workspaceId, userId);
  }

  // 2. GET /api/warmup/accounts
  if (path[0] === 'accounts' && path.length === 1) {
    return WarmupController.getAccounts(workspaceId, userId);
  }

  // 3. GET /api/warmup/accounts/:id/stats
  if (path[0] === 'accounts' && path.length === 3 && path[2] === 'stats') {
    return WarmupController.getAccountStats(workspaceId, path[1]);
  }

  // 4. GET /api/warmup/accounts/:id/logs
  if (path[0] === 'accounts' && path.length === 3 && path[2] === 'logs') {
    return WarmupController.getAccountLogs(workspaceId, path[1]);
  }

  // 5. GET /api/warmup/accounts/:id/dns
  if (path[0] === 'accounts' && path.length === 3 && path[2] === 'dns') {
    return WarmupController.getAccountDns(workspaceId, path[1]);
  }

  // 6. GET /api/warmup/admin/seeders
  if (path[0] === 'admin' && path[1] === 'seeders') {
    return WarmupController.getAdminSeeders();
  }

  // 7. GET /api/warmup/admin/eligible-emails
  if (path[0] === 'admin' && path[1] === 'eligible-emails') {
    return WarmupController.getEligibleEmails();
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// POST Route Mapping
export const POST = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. POST /api/warmup/admin/seeders
  if (path[0] === 'admin' && path[1] === 'seeders') {
    try {
      const body = await request.json();
      return WarmupController.toggleAdminSeeder(workspaceId, userId, body);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// PATCH Route Mapping
export const PATCH = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. PATCH /api/warmup/accounts/:id/toggle
  if (path[0] === 'accounts' && path.length === 3 && path[2] === 'toggle') {
    try {
      const body = await request.json();
      return WarmupController.toggleWarmup(workspaceId, userId, path[1], body);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
  }

  // 2. PATCH /api/warmup/accounts/:id/settings
  if (path[0] === 'accounts' && path.length === 3 && path[2] === 'settings') {
    try {
      const body = await request.json();
      return WarmupController.updateSettings(workspaceId, userId, path[1], body);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});

// DELETE Route Mapping
export const DELETE = withAuth<{ path?: string[] }>(async (request, context) => {
  const path = context.params.path || [];
  const { workspaceId, userId } = context;

  // 1. DELETE /api/warmup/admin/seeders/:id
  if (path[0] === 'admin' && path[1] === 'seeders' && path.length === 3) {
    return WarmupController.deleteAdminSeeder(workspaceId, userId, path[2]);
  }

  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
});
