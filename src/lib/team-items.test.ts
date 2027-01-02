import { describe, expect, it } from "vitest";
import { calendarEvents } from "./calendar";
import { personFacts, projectFacts } from "./facts";
import { sampleHub } from "./sample-data";
import {
  canManage,
  clampPlace,
  eventSchema,
  freePlace,
  ideaSchema,
} from "./team-items";

const today = "2026-12-30";
const data = sampleHub(today, "Sam Perera");
const event = {
  title: "Water forum",
  kind: "Conference",
  start: "2027-01-10",
  end: "2027-01-12",
  place: "Colombo",
  link: "",
  project: "",
  people: [],
  notes: "",
};

describe("events", () => {
  it("rejects bad dates and unsafe links", () => {
    const ok = (change: object) =>
      eventSchema.safeParse({ ...event, ...change }).success;
    expect(ok({})).toBe(true);
    expect(ok({ end: "2027-01-09" })).toBe(false);
    expect(ok({ end: "2028-01-09" })).toBe(false);
    expect(ok({ link: "javascript:alert(1)" })).toBe(false);
  });

  it("shows an event once, from its first day to its last", () => {
    const days = calendarEvents(
      { ...data, events: [{ ...event, id: "x", by: "", byEmail: "" }] },
      [],
    ).filter((item) => item.type === "event");
    expect(days.map((item) => [item.day, item.end])).toEqual([
      ["2027-01-10", "2027-01-12"],
    ]);
  });
});

describe("ideas", () => {
  it("places new notes in a gap and keeps notes on the board", () => {
    const first = freePlace([]);
    const second = freePlace([first]);
    expect(second).not.toEqual(first);
    expect(clampPlace(-50, 99999)).toEqual({ x: 0, y: 924 });
    expect(
      ideaSchema.safeParse({ text: "a", color: "yellow", ...second }).success,
    ).toBe(true);
  });

  it("lets only the author or an admin change one", () => {
    const actor = { name: "A", email: "A@x.org", isAdmin: false };
    expect(canManage({ byEmail: "a@x.org" }, actor)).toBe(true);
    expect(canManage({ byEmail: "b@x.org" }, actor)).toBe(false);
  });
});

describe("facts for the AI", () => {
  it("tells it about the right project and flags problems", () => {
    const facts = projectFacts(data, "flood", today) ?? "";
    expect(facts).toContain("River Flood Alerts");
    expect(facts).toContain("(overdue)");
    expect(facts).toContain("blocked by: Waiting for the translator");
    expect(facts).not.toContain("Python workbook");
    expect(projectFacts(data, "none", today)).toBeNull();
  });

  it("leaves out email addresses and full meeting notes", () => {
    const secret = {
      ...data,
      tasks: data.tasks.map((task) => ({
        ...task,
        ownerEmail: "hidden@example.org",
      })),
      meetings: data.meetings.map((note) => ({ ...note, body: "PRIVATE" })),
    };
    for (const facts of [
      projectFacts(secret, "flood", today),
      personFacts(secret, "Rahman, Nadia (IWMI)", today),
    ]) {
      expect(facts).toBeTruthy();
      expect(facts).not.toMatch(/@|PRIVATE/);
    }
    expect(personFacts(data, "Nobody Here", today)).toBeNull();
  });
});
