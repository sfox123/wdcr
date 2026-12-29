"use client";

import { Paperclip, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveWorkAction } from "@/app/work-actions";
import {
  type Actor,
  canApprove,
  canEdit,
  checkMove,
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

async function upload(file: File): Promise<WorkFile> {
  const contentType = file.type || "application/octet-stream";
  const response = await fetch("/api/files/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, contentType }),
  });
  if (!response.ok) throw new Error("upload_url_failed");
  const { url, key } = (await response.json()) as { url: string; key: string };
  const put = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  });
  if (!put.ok) throw new Error("upload_failed");
  return { name: file.name, key };
}

const fileHref = (file: WorkFile) =>
  file.key
    ? `/api/files/download?key=${encodeURIComponent(file.key)}`
    : file.url?.startsWith("https://")
      ? file.url
      : undefined;

export function WorkPanel({
  item,
  actor,
  wantedStage,
  onClose,
}: {
  item: WorkItem;
  actor: Actor;
  /** Set when a card was dropped somewhere that needs a note first. */
  wantedStage?: Stage;
  onClose: () => void;
}) {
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

  useEffect(() => {
    dialog.current?.showModal();
    if (wantedStage) noteField.current?.focus();
  }, [wantedStage]);

  const editable = canEdit(item, actor);
  const approver = canApprove(item, actor);
  const reviewing = item.stage === "review" && approver;
  const busy = saving || uploading;
  const allFiles = link.trim()
    ? [...files, { name: link.trim(), url: link.trim() }]
    : files;
  const unsaved =
    note.trim() !== "" || allFiles.length > 0 || content !== item.content;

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
        setMessage({ ok: false, text: workErrors[error] });
        noteField.current?.focus();
        return;
      }
    }
    startSaving(async () => {
      const result = await saveWorkAction({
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

  const close = () => {
    if (unsaved && !window.confirm("Close without saving your changes?"))
      return;
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="work-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className="ml-auto mr-0 h-dvh max-h-none w-full max-w-xl overflow-y-auto bg-[var(--surface)] p-5 text-[var(--text)] backdrop:bg-black/50 sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--accent)]">
            {item.kind === "task" ? "Task" : "Deliverable"}
            {item.project ? ` · ${item.project.name}` : ""}
          </p>
          <h2
            id="work-title"
            className="heading mt-1 break-words text-3xl font-bold"
          >
            {item.title}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {item.owner || "No owner yet"} · Due {item.due || "Not set"} ·{" "}
            {item.progress}%
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-[var(--sunk)]"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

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
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${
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
          <h3 className="heading text-2xl font-bold">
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
                  } catch {
                    setMessage({
                      ok: false,
                      text: "The file did not upload. Try again.",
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
                  onClick={() => save({ stage: "done" }, "Approved and done.")}
                  className="button bg-[var(--ok)] text-[var(--surface)]"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save({ stage: "doing" }, "Returned to Doing.")}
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
                  save({ stage: "review" }, "Submitted for approval.")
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
        <h3 className="heading text-2xl font-bold">History</h3>
        {item.updates.length ? (
          <ol className="mt-3 space-y-5">
            {item.updates.map((update) => (
              <li key={update.id} className="text-sm">
                <p className="text-[var(--muted)]">
                  <strong className="text-[var(--text)]">
                    {update.by || "Not set"}
                  </strong>{" "}
                  · {update.date}
                  {update.status ? ` · ${update.status}` : ""}
                </p>
                {update.note ? (
                  <p className="mt-1 whitespace-pre-wrap break-words text-base">
                    {update.note}
                  </p>
                ) : null}
                <Files files={update.files} />
              </li>
            ))}
          </ol>
        ) : (
          <>
            <p className="mt-2 text-sm text-[var(--muted)]">No updates yet.</p>
            <Files files={item.files} />
          </>
        )}
      </section>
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
