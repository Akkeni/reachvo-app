import { describe, it, expect } from "vitest";
import { CAMPAIGN_TEMPLATES } from "./templates-data";

describe("Predefined Campaign Templates Registry", () => {
  it("contains exactly 18 templates", () => {
    expect(CAMPAIGN_TEMPLATES.length).toBe(18);
  });

  it("ensures each template has correct attributes and schema structure", () => {
    const validCategories = ["all", "generate", "recruit", "connect", "engage"];

    for (const t of CAMPAIGN_TEMPLATES) {
      expect(t.id).toBeDefined();
      expect(t.name.length).toBeGreaterThan(0);
      expect(t.desc.length).toBeGreaterThan(0);
      expect(t.channels.length).toBeGreaterThan(0);
      expect(validCategories).toContain(t.category);
      expect(t.steps.length).toBeGreaterThan(0);

      // Verify all steps within this template
      const stepIds = new Set<string>();
      for (const step of t.steps) {
        expect(step.id).toBeDefined();
        stepIds.add(step.id);
      }

      for (const step of t.steps) {
        // Parent check: if parent_step_id is provided, it must exist in the same template
        if (step.parent_step_id !== null) {
          expect(stepIds.has(step.parent_step_id)).toBe(true);
        }

        // Branch checks
        expect(["main", "yes", "no"]).toContain(step.branch);

        // Condition checks
        if (step.kind === "condition") {
          expect(step.conditionType).toBeDefined();
          expect(typeof step.conditionType).toBe("string");
        }
      }
    }
  });

  it("checks specific template mappings (e.g. Lite Prospecting)", () => {
    const lite = CAMPAIGN_TEMPLATES.find((t) => t.id === "lite-prospecting");
    expect(lite).toBeDefined();
    
    // Check if it has the linkedin accepted condition
    const condition = lite?.steps.find((s) => s.kind === "condition");
    expect(condition).toBeDefined();
    expect(condition?.conditionType).toBe("linkedin_accepted");

    // Check branch children
    const yesSteps = lite?.steps.filter((s) => s.branch === "yes");
    const noSteps = lite?.steps.filter((s) => s.branch === "no");

    expect(yesSteps?.length).toBeGreaterThan(0);
    expect(noSteps?.length).toBeGreaterThan(0);
  });
});
