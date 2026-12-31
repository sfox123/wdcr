import type { HubExport, TeamEvent } from "./data";
import { addDays } from "./dates";
import { samePerson } from "./people";
import { stageLabel, type WorkItem, workItems, worksOn } from "./work";

const UPDATES = 12;
const NOTES = 5;

const workLine = (item: WorkItem, today: string) =>
  [
    `- ${item.kind}: ${item.title}`,
    `owner ${item.owner || "not set"}`,
    item.helpers.length ? `with ${item.helpers.join(", ")}` : "",
    item.deliverable ? `part of ${item.deliverable.title}` : "",
    `status ${stageLabel(item.stage)}`,
    `${item.progress}%`,
    `due ${item.due || "not set"}${item.due && item.due < today && item.stage !== "done" ? " (overdue)" : ""}`,
    item.stage === "blocked" ? `blocked by: ${item.blockedReason}` : "",
  ]
    .filter(Boolean)
    .join("; ");

const eventLine = (event: TeamEvent) =>
  `- ${event.kind}: ${event.title}; ${event.start} to ${event.end}; ${event.place || "place not set"}`;

const section = (title: string, lines: string[]) =>
  `${title}:\n${lines.length ? lines.join("\n") : "- none recorded"}`;

function updateLines(items: WorkItem[], since: string, by?: string) {
  return items
    .flatMap((item) => item.updates.map((update) => ({ item, update })))
    .filter(
      ({ update }) =>
        update.date >= since && (!by || samePerson(update.by, by)),
    )
    .sort((a, b) => b.update.date.localeCompare(a.update.date))
    .slice(0, UPDATES)
    .map(
      ({ item, update }) =>
        `- ${update.date}, ${update.by} on "${item.title}": ${[update.status, update.note.slice(0, 500)].filter(Boolean).join("; ") || "file added"}`,
    );
}

/**
 * What the AI is told: only records from the hub, without email addresses,
 * files or full meeting notes. Returns null if there is no such record.
 */
export function projectFacts(
  data: HubExport,
  id: string,
  today: string,
): string | null {
  const project = data.projects.find((item) => item.id === id);
  if (!project) return null;
  const items = workItems(data).filter((item) => item.project?.id === id);
  return [
    `Today: ${today}`,
    `Project: ${project.name}\nDescription: ${project.description || "not set"}\nStatus: ${project.status || "not set"}\nLead: ${project.lead || "not set"}\nDates: ${project.start || "not set"} to ${project.end || "not set"}\nNext report: ${project.nextReport || "not set"}`,
    section(
      "Work",
      items.map((item) => workLine(item, today)),
    ),
    section(
      "Updates in the last 60 days",
      updateLines(items, addDays(today, -60)),
    ),
    section(
      "Latest meeting summaries",
      data.meetings
        .filter((note) => note.project === id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, NOTES)
        .map(
          (note) =>
            `- ${note.date}, ${note.title}: ${note.summary.slice(0, 600)}`,
        ),
    ),
    section(
      "Coming events",
      (data.events ?? [])
        .filter((event) => event.project === id && event.end >= today)
        .map(eventLine),
    ),
  ].join("\n\n");
}

export function personFacts(
  data: HubExport,
  name: string,
  today: string,
): string | null {
  const person = data.config.team.members.find((member) =>
    samePerson(member, name),
  );
  if (!person) return null;
  const all = workItems(data);
  const items = all.filter((item) => worksOn(item, person));
  return [
    `Today: ${today}`,
    `Team member: ${person}`,
    section(
      "Projects they lead",
      data.projects
        .filter((project) => samePerson(project.lead, person))
        .map((project) => `- ${project.name}`),
    ),
    section(
      "Their work",
      items.map((item) => workLine(item, today)),
    ),
    section(
      "Their updates in the last 60 days",
      updateLines(all, addDays(today, -60), person),
    ),
    section(
      "Events they are going to",
      (data.events ?? [])
        .filter(
          (event) =>
            event.end >= today &&
            event.people.some((member) => samePerson(member, person)),
        )
        .map(eventLine),
    ),
  ].join("\n\n");
}
