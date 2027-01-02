"use client";

import { Paperclip, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/avatar";
import { askToClose } from "@/components/feedback";
import { fileHref } from "@/components/files";
import { useHubActions } from "@/components/hub-actions";
import { Name, useShortName } from "@/components/names";
import { DeliverableForm, TaskForm } from "@/components/record-forms";
import { closeDialog, onEscape } from "@/lib/close-dialog";
import type { HubExport } from "@/lib/data";
import { tooLarge, uploadHint } from "@/lib/files";
import { managesTask } from "@/lib/records";
import {
  type Actor,
  approverOf,
  canApprove,
  canEdit,
  checkMove,
  editsProject,
  isOwner,
  type Stage,
  stageLabel,
  stages,
  type WorkFile,
  type WorkItem,
  workErrors,
} from "@/lib/work";

const prompts: Partial<Record<Stage, string>> = {
  blocked: "What is blocking this?",
  review: "What did you finish?",
};

export function WorkPanel({
  item,
  data,
  actor,
  wantedStage,
  onOpenProject,
  onClose,
}: {
  item: WorkItem;
  data: HubExport;
  actor: Actor;
  onOpenProject: (id: string) => void;
  /** Set when a card was dropped somewhere that needs a note first. */
  wantedStage?: Stage;
  onClose: () => void;
}) {
  const short = useShortName();
  const { saveWork, upload } = useHubActions();
  const dialog = useRef<HTMLDialogElement>(null);
  const noteField = useRef<HTMLTextAreaElement>(null);
  const [wanted, setWanted] = useState(wantedStage);
  const [content, setContent] = useState(item.content);
  const [note, setNote] = useState("");
  const [progress, setProgress] = useState(item.progress);
  const [files, setFiles] = useState<WorkFile[]>([]);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [saving, startSaving] = useTransition();
  const [editing, setEditing] = useState(false);
  const task =
    item.kind === "task"
      ? data.tasks.find((record) => record.id === item.id)
      : undefined;
  const deliverable =
    item.kind === "deliverable"
      ? data.deliverables.find((record) => record.id === item.id)
      : undefined;
  const managed = task
    ? managesTask(task, item.project, actor)
    : Boolean(item.project && editsProject(item.project, actor));
  const team = data.config.team.members;

  useEffect(() => {
    dialog.current?.showModal();
    if (wantedStage) noteField.current?.focus();
  }, [wantedStage]);

  const editable = canEdit(item, actor);
  const approver = canApprove(item, actor);
  const approverName = item.project ? approverOf(item.project) : "";
  const reviewing = item.stage === "review" && approver;
  const busy = saving || uploading;
  const allFiles = link.trim()
    ? [...files, { name: link.trim(), url: link.trim() }]
    : files;
  const unsaved =
    note.trim() !== "" || allFiles.length > 0 || content !== item.content;

  const whoApproves = item.project
    ? approverName
      ? `Only ${short(approverName)}, who leads this project, can approve it.`
      : "This project has no lead on the team, so an administrator approves."
    : "Whoever created this task, or an administrator, approves it.";

  const save = (
    change: { stage?: Stage; claim?: boolean; contentOnly?: boolean },
    success: string,
  ) => {
    if (change.stage) {
      const error = checkMove(item, change.stage, actor, {
        note,
        hasFile: allFiles.length > 0,
      });
      if (error) {
        setWanted(change.stage);
        setMessage({
          ok: false,
          text:
            error === "approve_not_allowed" ? whoApproves : workErrors[error],
        });
        noteField.current?.focus();
        return;
      }
    }
    startSaving(async () => {
      const result = await saveWork({
        kind: item.kind,
        id: item.id,
        stage: change.stage,
        claim: change.claim,
        ...(change.contentOnly ? {} : { note, files: allFiles }),
        ...(editable && content !== item.content ? { content } : {}),
        ...(editable && progress !== item.progress && item.stage !== "done"
          ? { progress }
          : {}),
      }).catch(() => ({ ok: false, error: "failed" }) as const);
      if (!result.ok) {
        setMessage({ ok: false, text: workErrors[result.error] });
        return;
      }
      setMessage({ ok: true, text: success });
      setWanted(undefined);
      if (!change.contentOnly) {
        setNote("");
        setFiles([]);
        setLink("");
      }
    });
  };

  const close = async () => {
    if ((unsaved || editing) && !(await askToClose())) return;
    closeDialog(dialog.current, onClose);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="work-title"
      onKeyDown={onEscape(close)}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="modal modal-side ml-auto mr-0 h-dvh max-h-none w-full max-w-xl overflow-hidden bg-[var(--surface)] text-[var(--text)] open:flex open:flex-col sm:rounded-l-3xl"
    >
      <div className="flex shrink-0 items-start justify-between gap-4 bg-[var(--field)] px-5 py-5 text-white sm:px-8">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white/90">
            {item.kind === "task" ? "Task" : item.type || "Deliverable"}
            {item.project ? (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => {
                    if (item.project) onOpenProject(item.project.id);
                  }}
                  className="cursor-pointer underline underline-offset-4"
                >
                  {item.project.name}
                </button>
              </>
            ) : null}
            {item.deliverable ? ` · ${item.deliverable.title}` : ""}
          </p>
          <h2
            id="work-title"
            className="heading mt-1 line-clamp-3 break-words text-2xl font-semibold"
          >
            {item.title}
          </h2>
          <p className="mt-3 flex items-center gap-2 text-sm text-white/90">
            <Avatar name={item.owner} size={28} />
            <span>
              {item.owner ? <Name of={item.owner} /> : "No owner yet"}
              {item.helpers.length
                ? ` with ${item.helpers.map(short).join(", ")}`
                : ""}{" "}
              · Due {item.due || "Not set"} · {item.progress}%
              {item.kind === "deliverable"
                ? ` · Budget ${item.budget || "not set"}`
                : ""}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-8 sm:pb-8">
        {editing ? (
          <section
            aria-label="Edit details"
            className="mt-5 rounded-2xl bg-[var(--sunk)] p-4"
          >
            {task ? (
              <TaskForm
                task={task}
                projects={data.projects}
                deliverables={data.deliverables}
                team={team}
                onSaved={() => setEditing(false)}
                onCancel={() => setEditing(false)}
                onDeleted={onClose}
              />
            ) : deliverable ? (
              <DeliverableForm
                deliverable={deliverable}
                team={team}
                onSaved={() => setEditing(false)}
                onCancel={() => setEditing(false)}
                onDeleted={onClose}
              />
            ) : null}
          </section>
        ) : managed ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="button mt-4 mr-3 inline-flex items-center gap-2 bg-[var(--sunk)]"
          >
            <Pencil size={15} aria-hidden="true" />
            Edit title, people, date
          </button>
        ) : null}

        {item.owner || item.stage === "done" ? null : (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              save({ claim: true, contentOnly: true }, "This is yours now.")
            }
            className="button mt-4 bg-[var(--pop)] text-[var(--on-pop)]"
          >
            Assign to me
          </button>
        )}

        <fieldset className="mt-6" disabled={busy}>
          <legend className="text-sm font-semibold">Move to</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {stages.map((stage) => (
              <button
                key={stage.id}
                type="button"
                aria-pressed={stage.id === item.stage}
                onClick={() =>
                  stage.id === item.stage
                    ? undefined
                    : save(
                        { stage: stage.id },
                        `Moved to ${stageLabel(stage.id)}.`,
                      )
                }
                className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold ${
                  stage.id === item.stage
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border-[var(--line)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: stage.color }}
                />
                {stage.label}
              </button>
            ))}
          </div>
        </fieldset>

        <p
          role="status"
          className={
            message
              ? `mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${message.ok ? "bg-[var(--ok-soft)] text-[var(--ok)]" : "bg-[var(--critical-soft)] text-[var(--critical)]"}`
              : ""
          }
        >
          {message?.text}
        </p>

        {item.stage === "blocked" && item.blockedReason ? (
          <p className="mt-4 rounded-xl bg-[var(--critical-soft)] px-4 py-3 text-sm text-[var(--critical)]">
            Blocked: {item.blockedReason}
          </p>
        ) : null}

        {item.stage === "review" && !approver ? (
          <p className="mt-4 rounded-xl bg-[var(--soon-soft)] px-4 py-3 text-sm font-semibold text-[var(--soon)]">
            Waiting for{" "}
            {approverName ? short(approverName) : "an administrator"} to approve
            this.
          </p>
        ) : null}

        <section className="mt-6" aria-label="Files">
          <h3 className="text-sm font-semibold">Files and links</h3>
          {item.files.length ? (
            <Files files={item.files} />
          ) : (
            <p className="mt-1 text-sm text-[var(--muted)]">
              None yet. Attach one with your next update below.
            </p>
          )}
        </section>

        <label className="mt-6 block text-sm font-semibold">
          Content
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            readOnly={!editable}
            rows={5}
            placeholder="Details, working notes, steps, links…"
            className="field mt-2"
          />
        </label>
        {editable && content !== item.content ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => save({ contentOnly: true }, "Content saved.")}
            className="button mt-2 border border-[var(--accent)] text-[var(--accent)]"
          >
            Save content
          </button>
        ) : null}

        {editable || approver ? (
          <section className="mt-8 border-t border-[var(--line)] pt-6">
            <h3 className="heading text-2xl font-semibold">
              {reviewing ? "Review this work" : "Add an update"}
            </h3>
            <label className="mt-3 block text-sm font-semibold">
              {(wanted && prompts[wanted]) ||
                (reviewing ? "Comment (needed to return it)" : "Note")}
              <textarea
                ref={noteField}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                className="field mt-2"
              />
            </label>
            {editable && item.stage !== "done" ? (
              <label className="mt-4 block text-sm font-semibold">
                Progress: {progress}%
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={progress}
                  onChange={(event) => setProgress(Number(event.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
              </label>
            ) : null}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--muted)] px-4 py-3 text-sm font-semibold focus-within:outline-3 focus-within:outline-[var(--accent)]">
                <Paperclip size={17} aria-hidden="true" />
                {uploading ? "Uploading…" : "Attach a file"}
                <input
                  type="file"
                  disabled={busy}
                  accept=".pdf,.docx,.xlsx,.pptx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.mp3,.m4a,.wav,.webm"
                  className="sr-only"
                  onChange={async (event) => {
                    const input = event.target;
                    const file = input.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    setMessage(null);
                    try {
                      const uploaded = await upload(file);
                      setFiles((current) => [...current, uploaded]);
                      setMessage({
                        ok: true,
                        text: "File uploaded. Now save the update to keep it here.",
                      });
                    } catch (error) {
                      setMessage({
                        ok: false,
                        text:
                          error instanceof Error &&
                          error.message === "too_large"
                            ? tooLarge
                            : "The file did not upload. Try again.",
                      });
                    }
                    setUploading(false);
                    input.value = "";
                  }}
                />
              </label>
              <input
                type="url"
                aria-label="Link to the work"
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="or paste an https:// link"
                className="field"
              />
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">{uploadHint}</p>
            {files.length ? (
              <ul className="mt-3 space-y-1 text-sm">
                {files.map((file) => (
                  <li key={file.key} className="flex items-center gap-2">
                    <span className="min-w-0 truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((current) =>
                          current.filter((other) => other !== file),
                        )
                      }
                      className="cursor-pointer font-semibold text-[var(--critical)]"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-3">
              {reviewing ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      save({ stage: "done" }, "Approved and done.")
                    }
                    className="button bg-[var(--ok)] text-[var(--surface)]"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      save({ stage: "doing" }, "Returned to Doing.")
                    }
                    className="button border border-[var(--critical)] text-[var(--critical)]"
                  >
                    {isOwner(item, actor) ? "Take back" : "Return with comment"}
                  </button>
                </>
              ) : null}
              <button
                type="button"
                disabled={
                  busy ||
                  (!unsaved &&
                    (progress === item.progress || item.stage === "done"))
                }
                onClick={() => save({}, "Update saved.")}
                className="button bg-[var(--sunk)]"
              >
                Save update
              </button>
              {wanted && ["pending", "doing", "blocked"].includes(wanted) ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    save({ stage: wanted }, `Moved to ${stageLabel(wanted)}.`)
                  }
                  className="button bg-[var(--accent)] text-[var(--on-accent)]"
                >
                  Move to {stageLabel(wanted)}
                </button>
              ) : ["pending", "doing", "blocked"].includes(item.stage) ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    save(
                      { stage: "review" },
                      approverName && !approver
                        ? `Submitted. ${short(approverName)} approves it next.`
                        : "Submitted for approval.",
                    )
                  }
                  className="button bg-[var(--accent)] text-[var(--on-accent)]"
                >
                  Submit for approval
                </button>
              ) : null}
            </div>
          </section>
        ) : (
          <p className="mt-6 rounded-xl bg-[var(--sunk)] p-4 text-sm">
            {workErrors.not_allowed}
          </p>
        )}

        <section className="mt-8 border-t border-[var(--line)] pt-6">
          <h3 className="heading text-2xl font-semibold">History</h3>
          {item.updates.length ? (
            <ol className="mt-3 space-y-5">
              {item.updates.map((update, index) => (
                <li key={update.id} className="flex gap-3 text-sm">
                  <Avatar name={update.by} size={32} />
                  <div className="min-w-0">
                    <p className="text-[var(--muted)]">
                      <strong className="text-[var(--text)]">
                        {update.by ? <Name of={update.by} /> : "Not set"}
                      </strong>{" "}
                      · {update.date}
                      {update.status ? ` · ${update.status}` : ""}
                      {update.progress !==
                      (item.updates[index + 1]?.progress ?? 0)
                        ? ` · Progress ${update.progress}%`
                        : ""}
                    </p>
                    {update.note ? (
                      <p className="mt-1 whitespace-pre-wrap break-words text-base">
                        {update.note}
                      </p>
                    ) : null}
                    <Files files={update.files} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">No updates yet.</p>
          )}
        </section>
      </div>
    </dialog>
  );
}

function Files({ files }: { files: WorkFile[] }) {
  if (!files.length) return null;
  return (
    <ul className="mt-2 space-y-1">
      {files.map((file) => (
        <li key={file.key ?? file.url ?? file.name}>
          <a
            href={fileHref(file)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full items-center gap-2 font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            <Paperclip size={14} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-all">{file.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
