import type { HubExport } from "./data";
import { stageLabel, type WorkItem } from "./work";

export type EventType =
  "task" | "deliverable" | "event" | "paper" | "meeting" | "report" | "project";

export const eventTypes: Array<{ id: EventType; label: string; tint: string }> =
  [
    { id: "task", label: "Task due dates", tint: "var(--tint-pink)" },
    {
      id: "deliverable",
      label: "Deliverable due dates",
      tint: "var(--tint-peach)",
    },
    { id: "event", label: "Events", tint: "var(--pop-soft)" },
    { id: "paper", label: "Paper deadlines", tint: "var(--tint-coral)" },
    { id: "meeting", label: "Meetings and notes", tint: "var(--tint-sky)" },
    { id: "report", label: "Reports", tint: "var(--tint-lilac)" },
    { id: "project", label: "Project dates", tint: "var(--tint-mint)" },
  ];

export type CalendarEvent = {
  id: string;
  type: EventType;
  day: string;
  /** The last day, the same as `day` unless it is a longer event. */
  end: string;
  title: string;
  detail: string;
  person: string;
  done: boolean;
  target: "board" | "notes" | "projects" | "event" | "journal";
};

export function calendarEvents(
  data: HubExport,
  items: WorkItem[],
): CalendarEvent[] {
  const events: Array<Omit<CalendarEvent, "end"> & { end?: string }> =
    items.map((item) => ({
      id: item.key,
      type: item.kind,
      day: item.due,
      title: item.title,
      detail: `Due · ${stageLabel(item.stage)}`,
      person: item.owner,
      done: item.stage === "done",
      target: "board",
    }));
  for (const event of data.events ?? []) {
    events.push({
      id: event.id,
      type: "event",
      day: event.start,
      end: event.end,
      title: event.title,
      detail: [event.kind, event.place].filter(Boolean).join(" · "),
      person: event.people.length === 1 ? event.people[0] : "",
      done: false,
      target: "event",
    });
  }
  for (const paper of data.articles ?? []) {
    events.push({
      id: `paper-${paper.id}`,
      type: "paper",
      day: paper.deadline,
      title: paper.title,
      detail: `Paper deadline · ${paper.stage}`,
      person: paper.lead,
      done: ["Submitted", "Accepted", "Published"].includes(paper.stage),
      target: "journal",
    });
  }
  for (const note of data.meetings) {
    events.push({
      id: `note-${note.id}`,
      type: "meeting",
      day: note.date,
      title: note.title,
      detail: note.kind,
      person: note.authorName ?? "",
      done: false,
      target: "notes",
    });
  }
  for (const project of data.projects) {
    const dates = [
      ["report", project.nextReport, "Report due"],
      ["project", project.start, "Project starts"],
      ["project", project.end, "Project ends"],
    ] as const;
    for (const [type, day, detail] of dates) {
      events.push({
        id: `${detail}-${project.id}`,
        type,
        day: day ?? "",
        title: project.name,
        detail,
        person: project.lead ?? "",
        done: false,
        target: "projects",
      });
    }
  }
  return events
    .filter((event) => event.day)
    .map((event) => ({ ...event, end: event.end || event.day }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

export type Bar = {
  event: CalendarEvent;
  /** Column in the week, 0 to 6, and how many days it covers there. */
  from: number;
  span: number;
  lane: number;
};

/** Places a week's events in lanes, so a longer event is one unbroken bar. */
export function weekBars(events: CalendarEvent[], week: string[]): Bar[] {
  const lanes: number[] = [];
  return events
    .filter((event) => event.day <= week[6] && event.end >= week[0])
    .map((event) => {
      const from = Math.max(
        0,
        week.findIndex((day) => day >= event.day),
      );
      const last = week.findLastIndex((day) => day <= event.end);
      return { event, from, span: last - from + 1 };
    })
    .sort((a, b) => a.from - b.from || b.span - a.span)
    .map((bar) => {
      let lane = lanes.findIndex((busyTo) => busyTo < bar.from);
      if (lane < 0) lane = lanes.length;
      lanes[lane] = bar.from + bar.span - 1;
      return { ...bar, lane };
    });
}
