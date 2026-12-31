import type { HubExport } from "./data";
import { colomboDay } from "./dates";
import { displayName } from "./people";
import {
  type Actor,
  canEdit,
  checkMove,
  type Stage,
  stageLabel,
  toWorkItem,
  type WorkError,
  type WorkFile,
  type WorkKind,
} from "./work";

const deliverableStatus: Record<Stage, string> = {
  pending: "Not started",
  doing: "In progress",
  blocked: "In progress",
  review: "Ready for approval",
  done: "Done",
};

const taskStatus: Record<Stage, HubExport["tasks"][number]["status"]> = {
  pending: "assigned",
  doing: "doing",
  blocked: "blocked",
  review: "submitted",
  done: "done",
};

export type WorkChange = {
  kind: WorkKind;
  id: string;
  stage?: Stage;
  note: string;
  progress?: number;
  content?: string;
  files: WorkFile[];
  claim: boolean;
};

// Stored rows carry extra fields the app keeps but does not read.
// biome-ignore lint/suspicious/noExplicitAny: DynamoDB rows are untyped
type Row = Record<string, any>;
type Update = HubExport["updates"][number];

/** Works out what a change does. Saving is up to the caller. */
export function applyChange(
  {
    record,
    project,
    updates,
  }: {
    record: Row;
    project: HubExport["projects"][number] | undefined;
    updates: Update[];
  },
  change: WorkChange,
  actor: Actor,
  now: Date,
  updateId: string,
): { error: WorkError } | { next: Row; update: Update | null } {
  const item = toWorkItem(
    { kind: change.kind, record } as Parameters<typeof toWorkItem>[0],
    project,
    updates,
  );

  const stage = change.stage ?? item.stage;
  const error = checkMove(item, stage, actor, {
    note: change.note,
    hasFile: change.files.length > 0,
  });
  if (error) return { error };
  if (
    (change.content !== undefined || change.progress !== undefined) &&
    !canEdit(item, actor)
  )
    return { error: "not_allowed" };

  const moved = stage !== item.stage;
  const next: Row = { ...record };
  const starts = moved && ["doing", "blocked", "review"].includes(stage);
  const claims = !item.owner && (change.claim || starts);
  if (claims) {
    next.owner = displayName(actor.name);
    next.ownerEmail = actor.email;
  }
  if (change.content !== undefined) next.notes = change.content;
  if (change.progress !== undefined) next.progress = change.progress;
  if (moved || (claims && change.kind === "task")) {
    next.status =
      change.kind === "task"
        ? stage === "pending" && !next.owner
          ? "open"
          : taskStatus[stage]
        : deliverableStatus[stage];
  }
  if (moved) {
    next.blockedReason = stage === "blocked" ? change.note : "";
    if (stage === "review") next.submittedAt = now.toISOString();
    next.approvedAt = stage === "done" ? now.toISOString() : "";
    next.approvedBy = stage === "done" ? displayName(actor.name) : "";
  }

  const progressed = (next.progress ?? 0) !== (record.progress ?? 0);
  const history =
    moved || progressed || change.note || change.files.length || claims;
  const update = {
    id: updateId,
    deliverable: change.kind === "deliverable" ? change.id : "",
    task: change.kind === "task" ? change.id : "",
    project: record.project ?? "",
    by: displayName(actor.name),
    date: colomboDay(now),
    createdAt: now.toISOString(),
    note: change.note || (claims && !moved ? "Took this on" : ""),
    progress: next.progress ?? 0,
    status: moved ? `${stageLabel(item.stage)} → ${stageLabel(stage)}` : "",
    files: change.files,
  };

  return { next, update: history ? update : null };
}
