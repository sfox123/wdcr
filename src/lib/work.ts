import type { HubExport } from "./data";
import { ownerOf, samePerson } from "./people";

type Project = HubExport["projects"][number];
type Deliverable = HubExport["deliverables"][number];
type Task = HubExport["tasks"][number];

export type Stage = "pending" | "doing" | "blocked" | "review" | "done";
export type WorkKind = "task" | "deliverable";

export const stages: Array<{ id: Stage; label: string; color: string }> = [
  { id: "pending", label: "Pending", color: "#9fb0b8" },
  { id: "doing", label: "Doing", color: "#257de0" },
  { id: "blocked", label: "Blocked", color: "#dc3c3d" },
  { id: "review", label: "Submitted", color: "#6a4ce2" },
  { id: "done", label: "Done", color: "#0aac23" },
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
  files: WorkFile[];
};

export type WorkItem = {
  /** Also used in links, for example deliverable-123. */
  key: string;
  kind: WorkKind;
  id: string;
  title: string;
  project?: Project;
  owner: string;
  ownerEmail: string;
  creatorEmail: string;
  due: string;
  stage: Stage;
  progress: number;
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

  return {
    key: `${kind}-${record.id}`,
    kind,
    id: record.id,
    title: record.title,
    project,
    owner: ownerOf(record.owner),
    ownerEmail: record.ownerEmail ?? "",
    creatorEmail: record.creatorEmail ?? "",
    due: record.due,
    stage,
    progress: stage === "done" ? 100 : (record.progress ?? 0),
    content: record.notes ?? "",
    blockedReason: record.blockedReason ?? "",
    updates,
    files,
  };
}

export function workItems(data: HubExport): WorkItem[] {
  const projects = new Map(data.projects.map((item) => [item.id, item]));
  return [
    ...data.deliverables.map((record) =>
      toWorkItem(
        { kind: "deliverable", record },
        projects.get(record.project),
        data.updates,
      ),
    ),
    ...data.tasks.map((record) =>
      toWorkItem(
        { kind: "task", record },
        projects.get(record.project),
        data.updates,
      ),
    ),
  ].sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
}

const sameEmail = (a: string, b: string) =>
  a !== "" && a.toLowerCase() === b.toLowerCase();

export function isOwner(item: WorkItem, actor: Actor): boolean {
  return item.ownerEmail
    ? sameEmail(item.ownerEmail, actor.email)
    : samePerson(item.owner, actor.name);
}

function leads(item: WorkItem, actor: Actor): boolean {
  return Boolean(
    item.project &&
      (samePerson(item.project.lead, actor.name) ||
        sameEmail(item.project.creatorEmail ?? "", actor.email)),
  );
}

export function canEdit(item: WorkItem, actor: Actor): boolean {
  return (
    actor.isAdmin || !item.owner || isOwner(item, actor) || leads(item, actor)
  );
}

export function canApprove(item: WorkItem, actor: Actor): boolean {
  return (
    actor.isAdmin ||
    leads(item, actor) ||
    (!item.project && sameEmail(item.creatorEmail, actor.email))
  );
}

export const workErrors = {
  not_allowed:
    "Only the owner, the project lead or an administrator can change this.",
  approve_not_allowed: "Only the project lead or an administrator can approve.",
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
