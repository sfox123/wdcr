import { describe, expect, it } from "vitest";
import type { HubExport } from "./data";
import { colomboDay, daysBetween } from "./dates";
import { nextMoves, summariseOverview } from "./overview";

const today = "2026-12-29";

function hub(over: Partial<HubExport> = {}): HubExport {
  return {
    exportedOn: "",
    config: { team: { members: ["Person A", "Person B"] } },
    projects: [],
    deliverables: [],
    updates: [],
    meetings: [],
    tasks: [],
    approvals: [],
    ...over,
  };
}
const deliverable = (over: Partial<HubExport["deliverables"][number]>) => ({
  id: "d",
  project: "p",
  title: "D",
  type: "Report",
  owner: "Person A",
  due: "",
  status: "In progress",
  progress: 40,
  notes: "",
  ...over,
});
const task = (over: Partial<HubExport["tasks"][number]>) => ({
  id: "t",
  title: "T",
  project: "",
  owner: "Person B",
  due: "",
  status: "open" as const,
  ...over,
});

describe("dates", () => {
  it("uses the Colombo day and counts across a year end", () => {
    expect(colomboDay(new Date("2026-12-28T19:00:00Z"))).toBe("2026-12-29");
    expect(daysBetween("2026-12-29", "2027-01-02")).toBe(4);
    expect(daysBetween("2027-01-02", "2026-12-29")).toBe(-4);
  });
});

describe("overview", () => {
  it("orders attention: approval, blocked, overdue, risk, report", () => {
    const result = summariseOverview(
      hub({
        projects: [{ id: "p", name: "P", reporting: "Weekly" }],
        deliverables: [
          deliverable({ id: "1", status: "At risk" }),
          deliverable({ id: "2", due: "2026-12-28" }),
          deliverable({ id: "3", status: "Ready for approval" }),
          deliverable({ id: "4", status: "Done", due: "2026-01-01" }),
        ],
        tasks: [task({ status: "blocked" })],
      }),
      today,
    );
    expect(result.attention.map((item) => item.kind)).toEqual([
      "approval",
      "blocked",
      "overdue",
      "risk",
      "report",
    ]);
    expect(result.weather).toBe("storm");
    expect(result.averageProgress).toBe(55);
  });

  it("does not call work due today overdue", () => {
    const result = summariseOverview(
      hub({ deliverables: [deliverable({ due: today })] }),
      today,
    );
    expect(result.attention).toEqual([]);
    expect(result.weather).toBe("clear");
    expect(result.upcoming).toHaveLength(1);
  });

  it("flags dates outside the project and quiet work by reporting cycle", () => {
    const createdAt = "2026-12-15T06:00:00Z";
    const result = summariseOverview(
      hub({
        projects: [
          { id: "p", name: "P", reporting: "Weekly", nextReport: "2027-06-01" },
          { id: "q", name: "Q", end: "2027-01-10" },
        ],
        deliverables: [
          deliverable({ id: "1", createdAt }),
          deliverable({ id: "2", project: "q", createdAt }),
          deliverable({ id: "3", project: "q", due: "2027-02-01" }),
        ],
      }),
      today,
    );
    expect(result.attention.map((item) => [item.id, item.kind])).toEqual([
      ["deliverable-3", "dates"],
      ["deliverable-1", "quiet"],
    ]);
  });

  it("handles an empty hub without inventing progress", () => {
    const result = summariseOverview(hub(), today);
    expect(result.averageProgress).toBeNull();
    expect(result.weather).toBe("quiet");
    expect(result.workload).toHaveLength(2);
  });

  it("puts notes in the right week and drops old ones", () => {
    const note = (date: string) => ({
      id: date,
      project: "",
      title: "",
      kind: "",
      source: "",
      date,
      summary: "",
    });
    const weeks = summariseOverview(
      hub({ meetings: [note(today), note("2026-12-22"), note("2026-01-01")] }),
      today,
    ).notesByWeek;
    expect(weeks.slice(-2)).toEqual([1, 1]);
    expect(weeks.reduce((sum, value) => sum + value, 0)).toBe(2);
  });

  it("suggests my own work first, then the team's", () => {
    const data = hub({
      deliverables: [deliverable({})],
      tasks: [task({}), task({ id: "x", status: "done" })],
    });
    expect(nextMoves(data, "Person B").items.map((item) => item.id)).toEqual([
      "task-t",
    ]);
    expect(nextMoves(data, "Someone else")).toMatchObject({ mine: false });
    expect(nextMoves(data, "Someone else").items).toHaveLength(2);
  });
});
