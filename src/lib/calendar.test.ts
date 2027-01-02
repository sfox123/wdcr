import { describe, expect, it } from "vitest";
import { choose, defaultSeed } from "./avatar";
import { type CalendarEvent, calendarEvents, weekBars } from "./calendar";
import { addDays, addMonths, monthDays, weekDays } from "./dates";

describe("calendar days", () => {
  it("starts weeks on Monday and crosses the year", () => {
    expect(weekDays("2027-01-03")[0]).toBe("2026-12-28");
    expect(weekDays("2026-12-28")[6]).toBe("2027-01-03");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("moves by month without skipping short ones", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-01");
    expect(addMonths("2027-01-15", -1)).toBe("2026-12-01");
  });

  it("covers a month in whole weeks", () => {
    expect(monthDays("2027-02-10")).toHaveLength(28);
    const december = monthDays("2026-12-29");
    expect([december[0], december.at(-1)]).toEqual([
      "2026-11-30",
      "2027-01-03",
    ]);
  });
});

describe("calendar events", () => {
  it("shows only records that have a date", () => {
    const events = calendarEvents(
      {
        exportedOn: "",
        config: { team: { members: [] } },
        projects: [{ id: "p", name: "P", end: "2027-01-10", nextReport: "" }],
        deliverables: [],
        updates: [],
        meetings: [
          {
            id: "n",
            project: "",
            title: "N",
            kind: "Other",
            source: "",
            date: "2026-12-28",
            summary: "",
          },
        ],
        tasks: [],
        approvals: [],
      },
      [],
    );
    expect(events.map((event) => event.type)).toEqual(["meeting", "project"]);
  });
});

describe("bars in a week", () => {
  const event = (id: string, day: string, end = day) =>
    ({ id, day, end }) as CalendarEvent;
  it("draws a long event once and keeps others clear of it", () => {
    const week = weekDays("2027-01-06");
    const bars = weekBars(
      [
        event("before", "2026-12-20", "2027-01-05"),
        event("one", "2027-01-05"),
        event("long", "2027-01-06", "2027-01-08"),
        event("after", "2027-01-20"),
      ],
      week,
    );
    expect(bars.map((b) => [b.event.id, b.from, b.span, b.lane])).toEqual([
      ["before", 0, 2, 0],
      ["one", 1, 1, 1],
      ["long", 2, 3, 0],
    ]);
  });
});

describe("avatars", () => {
  it("gives a person the same face however their name is written", () => {
    expect(defaultSeed("Person, Ann (IWMI)")).toBe(defaultSeed("Ann Person"));
  });

  it("varies between seeds", () => {
    const picks = Array.from({ length: 60 }, (_, seed) =>
      choose([0, 1, 2, 3], seed, 1),
    );
    expect(new Set(picks).size).toBe(4);
  });
});
