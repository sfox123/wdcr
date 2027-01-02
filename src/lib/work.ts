import type { HubExport } from "./data";
import { leadOf, ownerOf, samePerson } from "./people";

type Project = HubExport["projects"][number];
type Deliverable = HubExport["deliverables"][number];
type Task = HubExport["tasks"][number];

export type Stage = "pending" | "doing" | "blocked" | "review" | "done";
export type WorkKind = "task" | "deliverable";

export const stages: Array<{
  id: Stage;
  label: string;
  color: string;
  tint: string;
}> = [
  {
    id: "pending",
    label: "Pending",
    color: "#c2479f",
    tint: "var(--tint-pink)",
  },
  { id: "doing", label: "Doing", color: "#d9822b", tint: "var(--tint-peach)" },
  {
    id: "blocked",
    label: "Blocked",
    color: "#d23f31",
    tint: "var(--tint-coral)",
  },
  {
    id: "review",
    label: "Submitted",
    color: "#0a87a3",
    tint: "var(--tint-sky)",
  },
  { id: "done", label: "Done", color: "#6a55e0", tint: "var(--tint-lilac)" },
];

export const stageLabel = (stage: Stage) =>
  stages.find((item) => item.id === stage)?.label ?? stage;

export type Actor = { name: string; email: string; isAdmin: boolean };

export type WorkFile = { name: string; key?: string; url?: string };

export type WorkUpdate = {
  id: string;
  by: string;
  date: string;
  note: string;
  status: string;
  progress: number;
  files: WorkFile[];
};

export type WorkItem = {
  /** Also used in links, for example deliverable-123. */
  key: string;
  kind: WorkKind;
  id: string;
  title: string;
  project?: Project;
  /** Tasks only: the deliverable this belongs to. */
  deliverable?: { id: string; title: string };
  /** Deliverables only. */
  type: string;
  budget: string;
  owner: string;
  helpers: string[];
  ownerEmail: string;
  creatorEmail: string;
  due: string;
  stage: Stage;
  progress: number;
  /** Every recorded progress figure in order, ending with today's. */
  trail: Array<{ date: string; progress: number }>;
  content: string;
  blockedReason: string;
  updates: WorkUpdate[];
  files: WorkFile[];
};

function deliverableStage(item: Deliverable): Stage {
  if (item.status === "Done") return "done";
  if (item.status === "Ready for approval") return "review";
  if (item.blockedReason) return "blocked";
  return item.status === "Not started" ? "pending" : "doing";
}

const taskStages: Record<Task["status"], Stage> = {
  open: "pending",
  assigned: "pending",
  doing: "doing",
  blocked: "blocked",
  submitted: "review",
  done: "done",
};

export function toWorkItem(
  source:
    | { kind: "deliverable"; record: Deliverable }
    | { kind: "task"; record: Task },
  project: Project | undefined,
  allUpdates: HubExport["updates"],
  deliverable?: { id: string; title: string },
): WorkItem {
  const { kind, record } = source;
  const updates = allUpdates
    .filter((update) =>
      kind === "task"
        ? update.task === record.id
        : update.deliverable === record.id,
    )
    .sort((a, b) =>
      (b.createdAt ?? b.date).localeCompare(a.createdAt ?? a.date),
    )
    .map((update) => ({
      id: update.id,
      by: update.by,
      date: update.date,
      note: update.note,
      status: update.status,
      progress: update.progress ?? 0,
      files: update.files ?? [],
    }));
  const files = updates.flatMap((update) => update.files);
  // Tasks saved before the shared history kept one file on the task itself.
  if (
    source.kind === "task" &&
    source.record.attachmentKey &&
    !files.some((file) => file.key === source.record.attachmentKey)
  ) {
    files.push({
      name: source.record.attachmentName || "Attachment",
      key: source.record.attachmentKey,
    });
  }
  const stage =
    source.kind === "task"
      ? taskStages[source.record.status]
      : deliverableStage(source.record);

  const progress = stage === "done" ? 100 : (record.progress ?? 0);
  const trail: WorkItem["trail"] = [];
  for (const update of [
    ...updates.toReversed(),
    { date: updates[0]?.date ?? "", progress },
  ]) {
    if ((trail.at(-1)?.progress ?? 0) !== update.progress)
      trail.push({ date: update.date, progress: update.progress });
  }

  return {
    key: `${kind}-${record.id}`,
    kind,
    id: record.id,
    title: record.title,
    project,
    deliverable,
    type: source.kind === "deliverable" ? source.record.type : "",
    budget: source.kind === "deliverable" ? (source.record.budget ?? "") : "",
    owner: ownerOf(record.owner),
    helpers: source.kind === "task" ? (source.record.helpers ?? []) : [],
    ownerEmail: record.ownerEmail ?? "",
    creatorEmail: record.creatorEmail ?? "",
    due: record.due,
    stage,
    progress,
    trail,
    content: record.notes ?? "",
    blockedReason: record.blockedReason ?? "",
    updates,
    files,
  };
}

export function workItems(data: HubExport): WorkItem[] {
  const projects = new Map(data.projects.map((item) => [item.id, item]));
  const deliverables = new Map(
    data.deliverables.map((item) => [item.id, item]),
  );
  const updates = new Map<string, HubExport["updates"]>();
  for (const update of data.updates) {
    const key = update.task
      ? `task-${update.task}`
      : `deliverable-${update.deliverable}`;
    const known = updates.get(key);
    if (known) known.push(update);
    else updates.set(key, [update]);
  }
  return [
    ...data.deliverables.map((record) =>
      toWorkItem(
        { kind: "deliverable", record },
        projects.get(record.project),
        updates.get(`deliverable-${record.id}`) ?? [],
      ),
    ),
    ...data.tasks.map((record) =>
      toWorkItem(
        { kind: "task", record },
        projects.get(record.project),
        updates.get(`task-${record.id}`) ?? [],
        deliverables.get(record.deliverable ?? ""),
      ),
    ),
  ].sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
}

const sameEmail = (a: string, b: string) =>
  a !== "" && a.toLowerCase() === b.toLowerCase();

/** The owner or anyone sharing the work. */
export function isOwner(item: WorkItem, actor: Actor): boolean {
  return (
    item.helpers.some((helper) => samePerson(helper, actor.name)) ||
    (item.ownerEmail
      ? sameEmail(item.ownerEmail, actor.email)
      : samePerson(item.owner, actor.name))
  );
}

export const worksOn = (item: WorkItem, person: string) =>
  [item.owner, ...item.helpers].some((name) => samePerson(name, person));

const leads = (item: WorkItem, actor: Actor) =>
  leadsProject(item.project, actor);

export function leadsProject(
  project: Project | undefined,
  actor: Actor,
): boolean {
  return Boolean(
    project &&
      ((!project.leadOutside && samePerson(leadOf(project), actor.name)) ||
        samePerson(project.coLead, actor.name) ||
        sameEmail(project.creatorEmail ?? "", actor.email)),
  );
}

/** Who approves a project's work: the lead, or the co-lead for an outside lead. */
export function approverOf(project: Project): string {
  return (project.leadOutside ? "" : leadOf(project)) || project.coLead || "";
}

/** Details can be filled in by the whole project team, not just the lead. */
export function editsProject(project: Project, actor: Actor): boolean {
  return (
    actor.isAdmin ||
    !leadOf(project) ||
    leadsProject(project, actor) ||
    (project.members ?? []).some((member) => samePerson(member, actor.name))
  );
}

export function canEdit(item: WorkItem, actor: Actor): boolean {
  return (
    actor.isAdmin || !item.owner || isOwner(item, actor) || leads(item, actor)
  );
}

export function canApprove(item: WorkItem, actor: Actor): boolean {
  if (!item.project)
    return actor.isAdmin || sameEmail(item.creatorEmail, actor.email);
  const approver = approverOf(item.project);
  if (!approver) return actor.isAdmin;
  return (
    samePerson(approver, actor.name) ||
    // Lets a second person check the lead's own work.
    (worksOn(item, approver) && samePerson(item.project.coLead, actor.name))
  );
}

export const workErrors = {
  not_allowed:
    "Only the owner, the project lead or an administrator can change this.",
  approve_not_allowed: "The project lead approves this.",
  submit_first: "Submit it for approval first. It is done once approved.",
  note_required: "Add a short note about what you finished, then submit.",
  file_required: "Attach a file or link to the finished work, then submit.",
  reason_required: "Say what is blocking this, so someone can help.",
  comment_required: "Add a comment to explain why this goes back.",
  changed_elsewhere:
    "Someone else just changed this. Refresh the page and try again.",
  not_found: "This item no longer exists.",
  invalid: "Check the form and try again. Links must start with https://.",
  failed: "That did not save. Check your connection and try again.",
} as const;

export type WorkError = keyof typeof workErrors;

/** These can be solved by filling in the panel. */
export const needsInput = (error: WorkError) =>
  [
    "note_required",
    "file_required",
    "reason_required",
    "comment_required",
  ].includes(error);

/** The one place that decides whether a card may move. Used by page and server. */
export function checkMove(
  item: WorkItem,
  to: Stage,
  actor: Actor,
  input: { note: string; hasFile: boolean },
): WorkError | null {
  const approver = canApprove(item, actor);
  const note = input.note.trim();

  if (to === item.stage) {
    return approver || canEdit(item, actor) ? null : "not_allowed";
  }
  if (to === "done") {
    if (item.stage !== "review") return "submit_first";
    return approver ? null : "approve_not_allowed";
  }
  if (item.stage === "done") {
    if (!approver) return "approve_not_allowed";
    if (!note) return "comment_required";
  } else if (item.stage === "review" && !isOwner(item, actor)) {
    if (!approver) return "not_allowed";
    if (!note) return "comment_required";
  } else if (!canEdit(item, actor)) {
    return "not_allowed";
  }
  if (to === "blocked" && !note) return "reason_required";
  if (to === "review") {
    if (!note) return "note_required";
    if (item.kind === "deliverable" && !input.hasFile && !item.files.length)
      return "file_required";
  }
  return null;
}
