import { z } from "zod";
import type {
  Article,
  BoardSession,
  HubExport,
  Partner,
  Profile,
} from "./data";
import { displayName, personKey, samePerson } from "./people";
import { canManage } from "./team-items";
import {
  type Actor,
  canEdit,
  editsProject,
  leadsProject,
  toWorkItem,
} from "./work";

/**
 * The forms for projects, deliverables, tasks, notes, people and whiteboard
 * sessions, and who may save them. The server and the sample page share this.
 */

export type Project = HubExport["projects"][number];
export type Deliverable = HubExport["deliverables"][number];
export type Task = HubExport["tasks"][number];
export type Note = HubExport["meetings"][number];

export const projectStatuses = ["Planned", "Active", "On hold", "Completed"];
export const reportingCycles = [
  "Weekly",
  "Fortnightly",
  "Monthly",
  "Quarterly",
  "Six-monthly",
  "Annual",
  "None",
];
export const deliverableTypes = [
  "Report",
  "Data",
  "Tool",
  "Training",
  "Journal article",
  "Model",
  "Other",
];
export const noteKinds = [
  "Project meeting",
  "External partner",
  "Workshop or event",
  "Collaboration discussion",
  "Other",
];
export const articleStages = [
  "Idea",
  "Writing",
  "Internal review",
  "Submitted",
  "In revision",
  "Accepted",
  "Published",
];

/** Working days in a year, shared out between projects. */
export const YEAR_DAYS = 220;
export const daysOf = (row: { days?: number; percent?: number }) =>
  row.days ?? Math.round(((row.percent ?? 0) * YEAR_DAYS) / 100);
/** Totals of half days, without rounding errors. */
export const sumDays = (rows: Array<{ days?: number; percent?: number }>) =>
  rows.reduce((sum, row) => sum + daysOf(row), 0);

export const notePlaces = ["In person", "Teams", "Zoom", "Other"];

const id = z.string().min(1).max(80);
const title = z.string().trim().min(2).max(180);
const text = (max: number) => z.string().trim().max(max).default("");
const day = z.union([z.literal(""), z.iso.date()]).default("");
const percent = z.number().int().min(0).max(100);
const rows = (max: number) =>
  z.array(z.string().trim().min(1).max(max)).max(60).default([]);
const link = z
  .union([z.literal(""), z.url({ protocol: /^https$/ }).max(2000)])
  .default("");
/** Sent when editing, so nobody overwrites a change they have not seen. */
const editing = { id: id.optional(), seen: z.string().max(40).optional() };

export const projectSchema = z
  .object({
    ...editing,
    name: z.string().trim().min(2).max(120),
    description: text(4000),
    status: text(40),
    category: text(80),
    subcategory: text(80),
    lead: text(120),
    leadOutside: z.boolean().default(false),
    coLead: text(120),
    members: rows(120),
    start: day,
    end: day,
    donor: text(180),
    budget: text(80),
    countries: rows(80),
    location: text(180),
    partners: rows(180),
    consultants: rows(180),
    outputs: rows(400),
    impact: text(4000),
    impactProgress: percent.nullable().default(null),
    reporting: text(40),
    nextReport: day,
    /** Titles to add as deliverables when the project is created. */
    deliverables: rows(180),
  })
  .refine(({ start, end }) => !start || !end || end >= start);
export type ProjectInput = z.input<typeof projectSchema>;

export const deliverableSchema = z.object({
  ...editing,
  project: id,
  title: title,
  type: text(40),
  owner: text(120),
  due: day,
  budget: text(80),
});
export type DeliverableInput = z.input<typeof deliverableSchema>;

export const taskSchema = z.object({
  ...editing,
  title: title,
  project: z.string().max(80).default(""),
  deliverable: z.string().max(80).default(""),
  owner: text(120),
  helpers: rows(120),
  due: day,
});
export type TaskInput = z.input<typeof taskSchema>;

export const noteSchema = z.object({
  ...editing,
  title: title,
  project: z.string().max(80).default(""),
  date: z.iso.date(),
  kind: text(60),
  source: text(60),
  with: text(400),
  summary: text(6000),
  // Leaves room below DynamoDB's 400 KB limit for scripts of 3 bytes a letter.
  body: text(120_000),
  attachmentKey: z
    .union([z.literal(""), z.string().startsWith("uploads/").max(500)])
    .default(""),
  attachmentName: text(180),
});
export type NoteInput = z.input<typeof noteSchema>;

export const profileSchema = z.object({
  person: z.string().trim().min(1).max(120),
  seen: z.string().max(40).optional(),
  title: text(120),
  time: z
    .array(
      z
        .object({
          project: z.string().max(80).default(""),
          label: text(80),
          days: z.number().multipleOf(0.5).min(0.5).max(366),
        })
        .refine((row) => row.project || row.label),
    )
    .max(40)
    .default([]),
});
export type ProfileInput = z.input<typeof profileSchema>;

export const sessionSchema = z.object({
  id: id.optional(),
  title: title,
  project: z.string().max(80).default(""),
});
export type SessionInput = z.input<typeof sessionSchema>;

export const articleSchema = z.object({
  ...editing,
  title: z.string().trim().min(2).max(300),
  journal: text(180),
  lead: text(120),
  coAuthors: rows(120),
  deadline: day,
  stage: z.enum(articleStages).default("Idea"),
  link,
  reviewers: rows(120),
  project: z.string().max(80).default(""),
  notes: text(4000),
});
export type ArticleInput = z.input<typeof articleSchema>;

export const partnerSchema = z
  .object({
    ...editing,
    name: text(120),
    organisation: text(180),
    department: text(180),
    role: text(120),
    country: text(80),
    email: z.union([z.literal(""), z.email().max(200)]).default(""),
    phone: text(60),
    link,
    projects: rows(80),
    notes: text(4000),
  })
  .refine(({ name, organisation }) => name || organisation);
export type PartnerInput = z.input<typeof partnerSchema>;

export const aboutSchema = z.object({ text: text(6000) });

export const recordKinds = [
  "project",
  "deliverable",
  "task",
  "note",
  "session",
  "article",
  "partner",
] as const;
export type RecordKind = (typeof recordKinds)[number];

export const recordErrors = {
  not_allowed:
    "You cannot change this. Ask the project lead or an administrator.",
  lead_only:
    "Only the current lead or an administrator can change the lead or co-lead.",
  changed_elsewhere:
    "Someone else just changed this. Copy anything you need, refresh the page and try again.",
  has_work: "This still has deliverables or tasks. Delete or move those first.",
  not_found: "This no longer exists. Refresh the page.",
  invalid:
    "Check the form. Names need at least 2 letters, links must start with https://, and an end date cannot be before the start.",
  failed: "That did not save. Check your connection and try again.",
} as const;
export type RecordError = keyof typeof recordErrors;
export type Saved =
  { ok: true; id: string } | { ok: false; error: RecordError };

type Stored = { updatedAt?: string };
const stale = (before: Stored | undefined, seen?: string) =>
  Boolean(before) && (before?.updatedAt ?? "") !== (seen ?? "");

const stamp = (actor: Actor, now: Date) => ({
  updatedAt: now.toISOString(),
  updatedBy: displayName(actor.name),
});
const made = (actor: Actor, now: Date) => ({
  createdAt: now.toISOString(),
  creatorName: displayName(actor.name),
  creatorEmail: actor.email,
});

export type Edit<T> = { next: T } | { error: RecordError };

export function editProject(
  before: Project | undefined,
  input: z.output<typeof projectSchema>,
  actor: Actor,
  now: Date,
  newId: string,
): Edit<Project> {
  const { id: _, seen, deliverables: __, ...fields } = input;
  if (!before) {
    return {
      next: {
        ...fields,
        ...made(actor, now),
        ...stamp(actor, now),
        id: newId,
        creator: displayName(actor.name),
      },
    };
  }
  if (!editsProject(before, actor)) return { error: "not_allowed" };
  if (stale(before, seen)) return { error: "changed_elsewhere" };
  const lead = before.lead || before.owner || "";
  if (
    lead &&
    (!samePerson(lead, fields.lead) ||
      Boolean(before.leadOutside) !== fields.leadOutside ||
      (before.coLead ?? "") !== fields.coLead) &&
    !actor.isAdmin &&
    !leadsProject(before, actor)
  )
    return { error: "lead_only" };
  // The old "owner" would otherwise bring back a lead someone removed.
  return {
    next: { ...before, ...fields, owner: "", ...stamp(actor, now) },
  };
}

export function editDeliverable(
  before: Deliverable | undefined,
  project: Project | undefined,
  input: z.output<typeof deliverableSchema>,
  actor: Actor,
  now: Date,
  newId: string,
): Edit<Deliverable> {
  if (!project) return { error: "not_found" };
  if (!editsProject(project, actor)) return { error: "not_allowed" };
  const { id: _, seen, project: projectId, ...fields } = input;
  if (!before) {
    return {
      next: {
        ...fields,
        ...made(actor, now),
        ...stamp(actor, now),
        id: newId,
        project: projectId,
        status: "Not started",
        progress: 0,
        notes: "",
      },
    };
  }
  if (stale(before, seen)) return { error: "changed_elsewhere" };
  return {
    next: {
      ...before,
      ...fields,
      ...stamp(actor, now),
      ownerEmail: samePerson(before.owner, fields.owner)
        ? before.ownerEmail
        : "",
    },
  };
}

/** `project` is where the task is now, or where a new one goes. */
export function editTask(
  before: Task | undefined,
  project: Project | undefined,
  input: z.output<typeof taskSchema>,
  actor: Actor,
  now: Date,
  newId: string,
): Edit<Task> {
  const { id: _, seen, ...fields } = input;
  const helpers = fields.helpers.filter(
    (name) => !samePerson(name, fields.owner),
  );
  if (!before) {
    return {
      next: {
        ...fields,
        helpers,
        ...made(actor, now),
        ...stamp(actor, now),
        id: newId,
        status: fields.owner ? "assigned" : "open",
      },
    };
  }
  if (!managesTask(before, project, actor)) return { error: "not_allowed" };
  if (stale(before, seen)) return { error: "changed_elsewhere" };
  return {
    next: {
      ...before,
      ...fields,
      helpers,
      ...stamp(actor, now),
      ownerEmail: samePerson(before.owner, fields.owner)
        ? before.ownerEmail
        : "",
      status: ["open", "assigned"].includes(before.status)
        ? fields.owner
          ? "assigned"
          : "open"
        : before.status,
    },
  };
}

export const managesTask = (
  task: Task,
  project: Project | undefined,
  actor: Actor,
) =>
  canEdit(toWorkItem({ kind: "task", record: task }, project, []), actor) ||
  Boolean(project && editsProject(project, actor)) ||
  canManage({ byEmail: task.creatorEmail ?? "" }, actor);

/** Anyone on the team may correct a note; it shows who did so last. */
export function editNote(
  before: Note | undefined,
  input: z.output<typeof noteSchema>,
  actor: Actor,
  now: Date,
  newId: string,
): Edit<Note> {
  const { id: _, seen, ...fields } = input;
  if (stale(before, seen)) return { error: "changed_elsewhere" };
  return {
    next: before
      ? { ...before, ...fields, ...stamp(actor, now) }
      : {
          ...fields,
          ...stamp(actor, now),
          id: newId,
          authorName: displayName(actor.name),
          authorEmail: actor.email,
          createdAt: now.toISOString(),
        },
  };
}

export const editsProfile = (person: string, actor: Actor) =>
  actor.isAdmin || samePerson(person, actor.name);

export function editProfile(
  before: Profile | undefined,
  input: z.output<typeof profileSchema>,
  actor: Actor,
  now: Date,
): Edit<Profile> {
  if (!editsProfile(input.person, actor)) return { error: "not_allowed" };
  if (stale(before, input.seen)) return { error: "changed_elsewhere" };
  return {
    next: {
      person: personKey(input.person),
      title: input.title,
      time: input.time.map((row) =>
        row.project ? { ...row, label: "" } : row,
      ),
      ...stamp(actor, now),
    },
  };
}

export function editSession(
  before: BoardSession | undefined,
  input: z.output<typeof sessionSchema>,
  actor: Actor,
  now: Date,
  newId: string,
): Edit<BoardSession> {
  const fields = { title: input.title, project: input.project };
  if (before)
    return canManage(before, actor)
      ? { next: { ...before, ...fields } }
      : { error: "not_allowed" };
  return {
    next: {
      ...fields,
      id: newId,
      by: displayName(actor.name),
      byEmail: actor.email,
      people: [displayName(actor.name)],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
  };
}

/** Papers and partners belong to the team: anyone may correct them. */
function editShared<T extends Article | Partner>(
  before: T | undefined,
  input: object & { id?: string; seen?: string },
  actor: Actor,
  now: Date,
  newId: string,
): Edit<T> {
  const { id: _, seen, ...fields } = input;
  if (stale(before, seen)) return { error: "changed_elsewhere" };
  return {
    next: {
      ...(before ?? {
        id: newId,
        by: displayName(actor.name),
        byEmail: actor.email,
        createdAt: now.toISOString(),
      }),
      ...fields,
      ...stamp(actor, now),
    } as T,
  };
}
export const editArticle = (
  before: Article | undefined,
  input: z.output<typeof articleSchema>,
  actor: Actor,
  now: Date,
  newId: string,
) => editShared<Article>(before, input, actor, now, newId);
export const editPartner = (
  before: Partner | undefined,
  input: z.output<typeof partnerSchema>,
  actor: Actor,
  now: Date,
  newId: string,
) => editShared<Partner>(before, input, actor, now, newId);

/** Null if this person may delete the record now. */
export function checkDelete(
  data: HubExport,
  kind: RecordKind,
  recordId: string,
  actor: Actor,
): RecordError | null {
  const find = <T extends { id: string }>(list: T[] = []) =>
    list.find((item) => item.id === recordId);
  const allow = (yes: boolean) => (yes ? null : "not_allowed");
  const projectOf = (projectId: string) =>
    data.projects.find((item) => item.id === projectId);

  if (kind === "project") {
    const project = find(data.projects);
    if (!project) return "not_found";
    if (!actor.isAdmin && !leadsProject(project, actor)) return "not_allowed";
    return [...data.deliverables, ...data.tasks].some(
      (item) => item.project === recordId,
    )
      ? "has_work"
      : null;
  }
  if (kind === "deliverable") {
    const item = find(data.deliverables);
    if (!item) return "not_found";
    const project = projectOf(item.project);
    if (!actor.isAdmin && !(project && editsProject(project, actor)))
      return "not_allowed";
    return data.tasks.some((task) => task.deliverable === recordId)
      ? "has_work"
      : null;
  }
  if (kind === "task") {
    const task = find(data.tasks);
    if (!task) return "not_found";
    return allow(
      actor.isAdmin ||
        leadsProject(projectOf(task.project), actor) ||
        canManage({ byEmail: task.creatorEmail ?? "" }, actor),
    );
  }
  if (kind === "note") {
    const note = find(data.meetings);
    if (!note) return "not_found";
    return allow(
      canManage({ byEmail: note.authorEmail ?? "" }, actor) ||
        samePerson(note.authorName, actor.name),
    );
  }
  const item =
    kind === "article"
      ? find(data.articles)
      : kind === "partner"
        ? find(data.partners)
        : find(data.sessions);
  return item ? allow(canManage(item, actor)) : "not_found";
}
