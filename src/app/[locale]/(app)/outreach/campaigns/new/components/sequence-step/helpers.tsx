import { SeqStep } from "./node-types";

// Find a step in the flat array sequence by tempId (matches field as id / tempId)
export function findStep(steps: SeqStep[], tempId: string | null): SeqStep | null {
  if (!tempId) return null;
  return steps.find((s) => s.id === tempId) || null;
}

// Remove a step and recursively remove all its children (descendants in condition branches)
export function removeStep(steps: SeqStep[], tempId: string): SeqStep[] {
  // Find descendants recursively
  const toRemove = new Set<string>([tempId]);
  
  let addedNew = true;
  while (addedNew) {
    addedNew = false;
    for (const s of steps) {
      if (s.parent_step_id && toRemove.has(s.parent_step_id) && !toRemove.has(s.id)) {
        toRemove.add(s.id);
        addedNew = true;
      }
    }
  }

  return steps.filter((s) => !toRemove.has(s.id));
}

// Update a specific step's fields
export function updateStep(steps: SeqStep[], tempId: string, patch: Partial<SeqStep>): SeqStep[] {
  return steps.map((s) => (s.id === tempId ? { ...s, ...patch } : s));
}

// Clone a step with a new unique tempId, and attach it to the parent immediately after the original
export function copyStep(steps: SeqStep[], tempId: string): SeqStep[] {
  const original = steps.find((s) => s.id === tempId);
  if (!original) return steps;

  const newId = `s_${Date.now()}`;
  const duplicate: SeqStep = {
    ...original,
    id: newId,
    label: original.label ? `${original.label} (Copy)` : undefined,
    config_data: original.config_data ? JSON.parse(JSON.stringify(original.config_data)) : undefined,
  };

  const next = [...steps];
  const idx = next.findIndex((s) => s.id === tempId);
  if (idx !== -1) {
    next.splice(idx + 1, 0, duplicate);
  } else {
    next.push(duplicate);
  }
  return next;
}

// Walk up the parent_step_id chain to see if childId is a descendant of parentId
export function isDescendant(steps: SeqStep[], childId: string, parentId: string): boolean {
  let current = steps.find((s) => s.id === childId);
  while (current && current.parent_step_id) {
    if (current.parent_step_id === parentId) return true;
    current = steps.find((s) => s.id === current!.parent_step_id);
  }
  return false;
}

// Insert a new step into the flat array sequence with designated parent and branch
export function insertStepAt(
  steps: SeqStep[],
  newStep: SeqStep,
  parentId: string | null,
  branch: "main" | "yes" | "no",
  insertBeforeId?: string | null
): SeqStep[] {
  // Point the new step's parent to the specified parentId and set the branch
  const stepToInsert = {
    ...newStep,
    parent_step_id: parentId,
    branch,
  };

  const next = [...steps];

  if (insertBeforeId) {
    const idx = next.findIndex((s) => s.id === insertBeforeId);
    if (idx !== -1) {
      next.splice(idx, 0, stepToInsert);
      return next;
    }
  }

  // Find if there is an existing step that shares this parent and branch
  // (Usually we insert at the end of the branch or swap/reorder)
  const children = steps.filter((s) => s.parent_step_id === parentId && s.branch === branch);
  
  if (children.length > 0) {
    // If children exist, we insert after the last child in the array
    const lastChild = children[children.length - 1];
    const idx = next.findIndex((s) => s.id === lastChild.id);
    next.splice(idx + 1, 0, stepToInsert);
  } else {
    // Otherwise, insert after the parent step in the array (for visual and execution continuity)
    if (parentId) {
      const parentIdx = next.findIndex((s) => s.id === parentId);
      if (parentIdx !== -1) {
        next.splice(parentIdx + 1, 0, stepToInsert);
        return next;
      }
    }
    next.push(stepToInsert);
  }
  
  return next;
}

// Recursively traverse the step tree in visual layout order (DFS)
export function flattenStepTree(list: SeqStep[]): SeqStep[] {
  const result: SeqStep[] = [];
  const traverse = (parentId: string | null, branch: "main" | "yes" | "no") => {
    const children = list.filter(
      (step) => step.parent_step_id === parentId && step.branch === branch
    );
    children.forEach((child) => {
      result.push(child);
      if (child.kind === "condition") {
        traverse(child.id, "yes");
        traverse(child.id, "no");
      }
      traverse(child.id, "main");
    });
  };
  traverse(null, "main");

  // Add any orphaned steps (steps that didn't fit into the tree structure for some reason)
  const orphaned = list.filter((s) => !result.some((rs) => rs.id === s.id));
  return [...result, ...orphaned];
}


