import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth.middleware';

export const POST = withAuth(async (request, context) => {
  const { workspaceId, userId } = context;

  try {
    const body = await request.json();
    return NextResponse.json({
      success: true,
      message: 'Report created successfully (placeholder)',
      data: { workspaceId, userId, ...body }
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create report' }, { status: 500 });
  }
});
