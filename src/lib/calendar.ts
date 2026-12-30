import type { HubExport } from "./data";
import { addDays } from "./dates";
import { stageLabel, type WorkItem } from "./work";

export type EventType =
  "task" | "deliverable" | "event" | "meeting" | "report" | "project";

export const eventTypes: Array<{ id: EventType; label: string; tint: string }> =
  [
    { id: "task", label: "Task due dates", tint: "var(--tint-pink)" },
    {
      id: "deliverable",
      label: "Deliverable due dates",
      tint: "var(--tint-peach)",
    },
    { id: "event", label: "Events", tint: "var(--pop-soft)" },
    { id: "meeting", label: "Meetings and notes", tint: "var(--tint-sky)" },
    { id: "report", label: "Reports", tint: "var(--tint-lilac)" },
    { id: "project", label: "Project dates", tint: "var(--tint-mint)" },
  ];

export type CalendarEvent = {
  id: string;
  type: EventType;
  day: string;
  title: string;
  detail: string;
  person: string;
  done: boolean;
  target: "board" | "notes" | "projects" | "event";
};

export function calendarEvents(
  data: HubExport,
  items: WorkItem[],
): CalendarEvent[] {
  const events: CalendarEvent[] = items.map((item) => ({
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
    for (let day = event.start; day <= event.end; day = addDays(day, 1)) {
      events.push({
        id: event.id,
        type: "event",
        day,
        title: event.title,
        detail: [event.kind, event.place].filter(Boolean).join(" · "),
        person: event.people.length === 1 ? event.people[0] : "",
        done: false,
        target: "event",
      });
    }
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
    .sort((a, b) => a.day.localeCompare(b.day));
}
