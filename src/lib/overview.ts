import type { HubExport } from "./data";
import { colomboDay, daysBetween, relativeDay } from "./dates";
import { ownerOf, samePerson, shortName } from "./people";

type Deliverable = HubExport["deliverables"][number];
type Task = HubExport["tasks"][number];

export type DeliverableState =
  "done" | "review" | "late" | "risk" | "going" | "idle";

export type AttentionKind =
  "approval" | "blocked" | "overdue" | "risk" | "report" | "dates" | "quiet";

export type Target = "projects" | "board" | "calendar";

export type AttentionItem = {
  id: string;
  kind: AttentionKind;
  title: string;
  detail: string;
  target: Target;
};

export type UpcomingItem = {
  id: string;
  title: string;
  label: string;
  day: string;
  target: Target;
};

export type Weather = "storm" | "clouds" | "clear" | "quiet";

const attentionOrder: AttentionKind[] = [
  "approval",
  "blocked",
  "overdue",
  "risk",
  "report",
  "dates",
  "quiet",
];

export function deliverableState(
  item: Deliverable,
  today: string,
): DeliverableState {
  if (item.status === "Done") return "done";
  if (item.status === "Ready for approval") return "review";
  if (item.due && item.due < today) return "late";
  if (item.status === "At risk") return "risk";
  return item.status === "In progress" ? "going" : "idle";
}

/** 100% is shown only once the work is done. */
export function shownProgress(item: Deliverable): number {
  return item.status === "Done" ? 100 : item.progress;
}

const isOpenTask = (task: Task) => task.status !== "done";

function quietLimit(reporting?: string) {
  if (reporting === "Weekly") return 10;
  if (reporting === "Fortnightly") return 18;
  return 35;
}

function attentionItems(data: HubExport, today: string): AttentionItem[] {
  const projects = new Map(data.projects.map((item) => [item.id, item]));
  const items: AttentionItem[] = [];
  const who = (owner: string) => shortName(owner, data.config.team.members);

  for (const item of data.deliverables) {
    const state = deliverableState(item, today);
    if (state === "done") continue;
    const project = projects.get(item.project);
    const owner = who(ownerOf(item.owner)) || "Owner not set";
    const add = (kind: AttentionKind, detail: string) =>
      items.push({
        id: `deliverable-${item.id}`,
        kind,
        title: item.title,
        detail: `${owner} · ${detail}`,
        target: "board",
      });

    if (state === "review") {
      add("approval", "waiting for approval");
      continue;
    }
    if (item.blockedReason) {
      add("blocked", item.blockedReason);
      continue;
    }
    if (state === "late") {
      add("overdue", `was due ${relativeDay(today, item.due)}`);
      continue;
    }
    if (state === "risk") {
      add("risk", `due ${item.due || "Not set"}`);
      continue;
    }
    if (item.due && project?.end && item.due > project.end) {
      add("dates", `due ${item.due}, but the project ends ${project.end}`);
      continue;
    }
    if (item.due && project?.start && item.due < project.start) {
      add("dates", `due ${item.due}, but the project starts ${project.start}`);
      continue;
    }
    const lastSeen = [
      item.createdAt ? colomboDay(new Date(item.createdAt)) : "",
      ...data.updates
        .filter((update) => update.deliverable === item.id)
        .map((update) => update.date),
    ]
      .filter(Boolean)
      .sort()
      .at(-1);
    if (lastSeen) {
      const quietDays = daysBetween(lastSeen, today);
      if (quietDays > quietLimit(project?.reporting)) {
        add("quiet", `no update for ${quietDays} days`);
      }
    }
  }

  for (const task of data.tasks.filter(isOpenTask)) {
    const add = (kind: AttentionKind, detail: string) =>
      items.push({
        id: `task-${task.id}`,
        kind,
        title: task.title,
        detail: `${who(ownerOf(task.owner)) || "Unassigned"} · ${detail}`,
        target: "board",
      });
    if (task.status === "submitted") add("approval", "waiting for approval");
    else if (task.status === "blocked")
      add("blocked", task.blockedReason || "reason not set");
    else if (task.due && task.due < today)
      add("overdue", `was due ${relativeDay(today, task.due)}`);
  }

  for (const project of data.projects) {
    if (project.status === "Completed") continue;
    const add = (detail: string) =>
      items.push({
        id: `report-${project.id}`,
        kind: "report",
        title: `${project.name} report`,
        detail,
        target: "projects",
      });
    if (project.nextReport) {
      if (daysBetween(today, project.nextReport) <= 14)
        add(`due ${relativeDay(today, project.nextReport)}`);
    } else if (project.reporting && project.reporting !== "None") {
      add(`${project.reporting} reporting, but next date is not set`);
    }
  }

  return items.sort(
    (a, b) => attentionOrder.indexOf(a.kind) - attentionOrder.indexOf(b.kind),
  );
}

function upcomingItems(data: HubExport, today: string): UpcomingItem[] {
  const items: UpcomingItem[] = [];
  const add = (item: Omit<UpcomingItem, "day"> & { day?: string }) => {
    if (!item.day) return;
    const days = daysBetween(today, item.day);
    if (days >= 0 && days <= 30) items.push({ ...item, day: item.day });
  };

  for (const item of data.deliverables) {
    if (item.status === "Done") continue;
    add({
      id: `deliverable-${item.id}`,
      title: item.title,
      label: "Deliverable due",
      day: item.due,
      target: "board",
    });
  }
  for (const task of data.tasks.filter(isOpenTask)) {
    add({
      id: `task-${task.id}`,
      title: task.title,
      label: "Task due",
      day: task.due,
      target: "board",
    });
  }
  for (const project of data.projects) {
    if (project.status === "Completed") continue;
    for (const [key, label, day] of [
      ["start", "Project starts", project.start],
      ["report", "Report due", project.nextReport],
      ["end", "Project ends", project.end],
    ] as const) {
      add({
        id: `${key}-${project.id}`,
        title: project.name,
        label,
        day,
        target: "projects",
      });
    }
  }
  for (const event of data.events ?? []) {
    if (event.end < today) continue;
    add({
      id: `event-${event.id}`,
      title: event.title,
      label: event.kind,
      day: event.start < today ? today : event.start,
      target: "calendar",
    });
  }
  return items.sort((a, b) => a.day.localeCompare(b.day));
}

function countBy<T extends string>(values: T[]): Map<T, number> {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

/** Roster order, never sorted by load: the hub does not rank people. */
function workload(data: HubExport) {
  const roster = data.config.team.members;
  const nameOf = (owner: string) =>
    roster.find((name) => samePerson(name, owner)) ?? "";
  const deliverables = countBy(
    data.deliverables
      .filter((item) => item.status !== "Done")
      .map((item) => nameOf(item.owner)),
  );
  const actions = countBy(
    data.tasks.filter(isOpenTask).map((task) => nameOf(task.owner)),
  );
  return [...roster, ""]
    .map((name) => ({
      name: name || "Not set or not on the roster",
      known: name !== "",
      deliverables: deliverables.get(name) ?? 0,
      actions: actions.get(name) ?? 0,
    }))
    .filter((row, index) => {
      return index < roster.length || row.deliverables + row.actions > 0;
    });
}

/** Thirteen seven-day buckets, oldest first; the last one ends today. */
function notesByWeek(data: HubExport, today: string): number[] {
  const weeks = Array<number>(13).fill(0);
  for (const note of data.meetings) {
    if (!note.date) continue;
    const age = daysBetween(note.date, today);
    const week = Math.floor(age / 7);
    if (age >= 0 && week < weeks.length) weeks[weeks.length - 1 - week] += 1;
  }
  return weeks;
}

/** Open work to suggest: the person's own items, or the team's if they have none. */
export function nextMoves(data: HubExport, userName: string) {
  const all = [
    ...data.deliverables
      .filter((item) => !["Done", "Ready for approval"].includes(item.status))
      .map((item) => ({
        id: `deliverable-${item.id}`,
        title: item.title,
        owner: ownerOf(item.owner) || "Not set",
        due: item.due,
        target: "board" as const,
      })),
    ...data.tasks
      .filter((task) => !["done", "submitted"].includes(task.status))
      .map((task) => ({
        id: `task-${task.id}`,
        title: task.title,
        owner: ownerOf(task.owner) || "Unassigned",
        due: task.due,
        target: "board" as const,
      })),
  ];
  const mine = all.filter((item) => samePerson(item.owner, userName));
  return { mine: mine.length > 0, items: mine.length ? mine : all };
}

export function summariseOverview(data: HubExport, today: string) {
  const attention = attentionItems(data, today);
  const openActions = data.tasks.filter(isOpenTask).length;
  const count = data.deliverables.length;
  const weather: Weather = attention.some((item) =>
    ["blocked", "overdue"].includes(item.kind),
  )
    ? "storm"
    : attention.length
      ? "clouds"
      : count + openActions
        ? "clear"
        : "quiet";

  return {
    attention,
    weather,
    upcoming: upcomingItems(data, today),
    openActions,
    activeProjects: data.projects.filter((item) => item.status === "Active")
      .length,
    done: data.deliverables.filter((item) => item.status === "Done").length,
    reportsDue: data.projects.filter(
      (item) =>
        item.status !== "Completed" &&
        item.nextReport &&
        daysBetween(today, item.nextReport) <= 14,
    ).length,
    averageProgress: count
      ? Math.round(
          data.deliverables.reduce(
            (sum, item) => sum + shownProgress(item),
            0,
          ) / count,
        )
      : null,
    states: countBy(
      data.deliverables.map((item) => deliverableState(item, today)),
    ),
    types: [...countBy(data.deliverables.map((item) => item.type || "Not set"))]
      .map(([label, total]) => ({ label, total }))
      .sort((a, b) => b.total - a.total),
    workload: workload(data),
    notesByWeek: notesByWeek(data, today),
  };
}
