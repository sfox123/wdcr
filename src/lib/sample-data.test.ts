import { describe, expect, it } from "vitest";
import { summariseOverview } from "./overview";
import { samePerson } from "./people";
import { sampleHub } from "./sample-data";
import { stages, workItems } from "./work";
import { applyChange } from "./work-change";

const today = "2026-12-29";
const data = sampleHub(today, "Sam Perera");

describe("sample hub", () => {
  it("fills every column and points only at records that exist", () => {
    const items = workItems(data);
    expect(new Set(items.map((item) => item.stage)).size).toBe(stages.length);
    const projects = new Set(["", ...data.projects.map(({ id }) => id)]);
    for (const row of [...data.deliverables, ...data.tasks, ...data.meetings])
      expect(projects.has(row.project)).toBe(true);
    for (const { owner } of items)
      expect(
        !owner || data.config.team.members.some((n) => samePerson(n, owner)),
      ).toBe(true);
  });

  it("shows notes across the months and has no quiet surprises", () => {
    const summary = summariseOverview(data, today);
    expect(summary.weather).toBe("storm");
    expect(summary.notesByWeek.filter(Boolean).length).toBeGreaterThan(6);
  });

  it("applies the same change rules as the real hub", () => {
    const record = data.tasks[8];
    const actor = {
      name: "Perera, Sam",
      email: "s@example.org",
      isAdmin: false,
    };
    const change = {
      kind: "task" as const,
      id: record.id,
      stage: "doing" as const,
      note: "",
      files: [],
      claim: false,
    };
    const result = applyChange(
      { record, project: undefined, updates: [] },
      change,
      actor,
      new Date("2026-12-29T06:00:00Z"),
      "u",
    );
    expect(result).toMatchObject({
      next: { owner: "Sam Perera", status: "doing" },
      update: { status: "Pending → Doing", date: today },
    });
  });
});
