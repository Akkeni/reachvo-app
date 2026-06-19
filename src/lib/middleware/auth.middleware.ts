import { NextResponse } from 'next/server';
import { WORKSPACE_ID } from '@/lib/constants'
export interface AuthenticatedRequestContext<T = Record<string, string>> {
  workspaceId: string;
  userId: string;
  params: T;
}

export type AuthenticatedRouteHandler<T = Record<string, string>> = (
  request: Request,
  context: AuthenticatedRequestContext<T>
) => Promise<NextResponse> | NextResponse;

/**
 * Middleware wrapper to enforce authentication and inject workspaceId/userId context.
 */
export function withAuth<T = Record<string, string>>(handler: AuthenticatedRouteHandler<T>) {
  return async (request: Request, context?: { params?: Promise<T> | T }) => {
    // TODO: Re-enable token validation after testing
    // Validate API token if configured in environment
    // const expectedToken = process.env.API_SECRET_TOKEN;
    // if (expectedToken) {
    //   const authHeader = request.headers.get('Authorization') || request.headers.get('x-api-token');
    //   const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
    //   if (token !== expectedToken) {
    //     return NextResponse.json({ error: 'Unauthorized: Invalid API Token' }, { status: 401 });
    //   }
    // }

    // Extract headers or mock session variables for local verification
    let workspaceId = request.headers.get('x-workspace-id');
    let userId = request.headers.get('x-user-id');

    if (process.env.NODE_ENV !== 'production') {
      // In local dev, allow falling back to mocks
      workspaceId = workspaceId || WORKSPACE_ID;
      userId = userId || 'default-user';
    }

    if (!workspaceId || !userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = context?.params
      ? (context.params instanceof Promise ? await context.params : context.params)
      : ({} as T);

    return handler(request, { workspaceId, userId, params: resolvedParams });
  };
}

/**
 * Middleware wrapper to restrict access to a specific role.
 */
export function withRole<T = Record<string, string>>(role: string, handler: AuthenticatedRouteHandler<T>) {
  return withAuth<T>(async (request, context) => {
    // Resolve user role
    const userRole = request.headers.get('x-user-role') || 'admin';

    if (userRole !== role) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return handler(request, context);
  });
}

