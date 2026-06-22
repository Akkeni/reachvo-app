import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/backend/services/auth.service';

export type UserRole = 'member' | 'admin';

export interface AuthenticatedRequestContext<T = Record<string, string>> {
  workspaceId: string;
  userId: string;
  params: T;
  role: UserRole;
}

export type AuthenticatedRouteHandler<T = Record<string, string>> = (
  request: Request,
  context: AuthenticatedRequestContext<T>
) => Promise<NextResponse> | NextResponse;

/**
 * Middleware wrapper to enforce authentications and resolve workspaceId/userId context.
 */
export function withAuth<T = Record<string, string>>(handler: AuthenticatedRouteHandler<T>) {
  return async (request: Request, context?: { params?: Promise<T> | T }) => {
    try {
      const supabase = await createClient();
      const { data: { user }, error } = await supabase.auth.getUser();

      if (error || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      // Fetch user profile securely to resolve role and parent workspace boundaries
      const userContext = await AuthService.getUserContext(user.id);
      if (!userContext) {
        return NextResponse.json({ error: 'Unauthorized: Profile synchronization pending' }, { status: 401 });
      }

      const resolvedParams = context?.params
        ? (context.params instanceof Promise ? await context.params : context.params)
        : ({} as T);

      return handler(request, {
        workspaceId: userContext.workspaceId,
        userId: userContext.id,
        role: userContext.role as UserRole,
        params: resolvedParams,
      });
    } catch {
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  };
}

/**
 * Middleware wrapper to restrict access to a specific role.
 */
export function withRole<T = Record<string, string>>(role: UserRole, handler: AuthenticatedRouteHandler<T>) {
  return withAuth<T>(async (request, context) => {
    if (context.role !== role) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return handler(request, context);
  });
}
