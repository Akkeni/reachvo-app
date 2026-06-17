import { prisma } from '@/lib/prisma';
import { WORKSPACE_ID, WORKSPACE_NAME } from '@/lib/constants';

export class WorkspaceModel {
  /**
   * Ensures a workspace row exists, creating it if it doesn't.
   * Used before inserting any workspace-scoped records to satisfy the FK constraint.
   * The `name` defaults to a human-readable label derived from the workspaceId.
   */
  static async ensureExists(workspaceId: string, plan: string = 'pro'): Promise<void> {
    const name =
      workspaceId === WORKSPACE_ID
        ? WORKSPACE_NAME
        : `Workspace ${workspaceId}`;

    await prisma.workspace.upsert({
      where: { id: workspaceId },
      update: {},
      create: { id: workspaceId, name, plan },
    });
  }
}
