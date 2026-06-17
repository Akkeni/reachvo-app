import { NextResponse } from 'next/server';
import { WORKSPACE_ID } from '@/lib/constants'
export interface AuthenticatedRequestContext {
  workspaceId: string;
  userId: string;
}

export type AuthenticatedRouteHandler = (
  request: Request,
  context: AuthenticatedRequestContext
) => Promise<NextResponse> | NextResponse;

/**
 * Middleware wrapper to enforce authentication and inject workspaceId/userId context.
 */
export function withAuth(handler: AuthenticatedRouteHandler) {
  return async (request: Request) => {
    // Validate API token if configured in environment
    const expectedToken = process.env.API_SECRET_TOKEN;
    if (expectedToken) {
      const authHeader = request.headers.get('Authorization') || request.headers.get('x-api-token');
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
      if (token !== expectedToken) {
        return NextResponse.json({ error: 'Unauthorized: Invalid API Token' }, { status: 401 });
      }
    }

    // Extract headers or mock session variables for local verification
    const workspaceId = request.headers.get('x-workspace-id') || WORKSPACE_ID;
    const userId = request.headers.get('x-user-id') || 'demo-user';

    if (!workspaceId || !userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return handler(request, { workspaceId, userId });
  };
}

/**
 * Middleware wrapper to restrict access to a specific role.
 */
export function withRole(role: string, handler: AuthenticatedRouteHandler) {
  return withAuth(async (request, context) => {
    // Resolve user role
    const userRole = request.headers.get('x-user-role') || 'admin';

    if (userRole !== role) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return handler(request, context);
  });
}
