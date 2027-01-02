"use client";

import { FileText, Mic, Paperclip, Plus, Sparkles } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Dialog } from "@/components/dialog";
import { ask } from "@/components/feedback";
import { fileHref } from "@/components/files";
import { FormEnd, SelectField, TextField } from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import {
  clearMeetingDraft,
  type MeetingDraft,
  readMeetingDraft,
} from "@/components/meeting";
import { useShortName } from "@/components/names";
import { useSave } from "@/components/record-forms";
import type { HubExport } from "@/lib/data";
import { tooLarge, uploadHint } from "@/lib/files";
import { type Note, noteKinds, notePlaces, type Project } from "@/lib/records";

const PAGE = 20;

export function Notes({
  data,
  meetingOn,
  noteOpen,
  onOpen,
  onNew,
  onStartMeeting,
}: {
  data: HubExport;
  meetingOn: boolean;
  noteOpen: boolean;
  onOpen: (id: string) => void;
  onNew: (draft?: MeetingDraft) => void;
  onStartMeeting: () => void;
}) {
  const [text, setText] = useState("");
  const [project, setProject] = useState("");
  const [kind, setKind] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [draft, setDraft] = useState<MeetingDraft | null>(null);
  // Looks again whenever the note window closes, saved or not.
  useEffect(() => {
    if (!noteOpen) setDraft(readMeetingDraft());
  }, [noteOpen]);
  const names = new Map(data.projects.map(({ id, name }) => [id, name]));
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = data.meetings
    .filter((note) => {
      const all = [
        note.title,
        note.summary,
        note.with,
        note.authorName,
        names.get(note.project),
      ]
        .join(" ")
        .toLowerCase();
      return (
        words.every((word) => all.includes(word)) &&
        (!project || note.project === project) &&
        (!kind || note.kind === kind)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={meetingOn}
          onClick={onStartMeeting}
          className="button flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <Mic size={18} aria-hidden="true" />
          {meetingOn ? "Meeting running" : "Start meeting"}
        </button>
        <button
          type="button"
          onClick={() => onNew()}
          className="button flex items-center gap-2 bg-[var(--surface)]"
        >
          <Plus size={18} aria-hidden="true" />
          Write a note
        </button>
        <input
          type="search"
          aria-label="Search notes"
          placeholder="Search notes…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="field w-auto! min-w-40 flex-1 rounded-full! border-transparent! px-5!"
        />
        <select
          aria-label="Filter by project"
          value={project}
          onChange={(event) => setProject(event.target.value)}
          className="field w-auto! max-w-52 rounded-full! border-transparent! text-sm!"
        >
          <option value="">All projects</option>
          {data.projects.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by kind"
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          className="field w-auto! max-w-52 rounded-full! border-transparent! text-sm!"
        >
          <option value="">All kinds</option>
          {noteKinds.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      {draft && !meetingOn ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-[var(--soon-soft)] px-4 py-3 text-sm text-[var(--soon)]">
          <span className="min-w-0 flex-1 basis-60">
            <strong>“{draft.title}” was not saved.</strong> Its text is still on
            this device.
          </span>
          <button
            type="button"
            onClick={() => {
              onNew(draft);
              setDraft(null);
            }}
            className="button bg-[var(--pop)] text-[var(--on-pop)]"
          >
            Open it
          </button>
          <button
            type="button"
            onClick={async () => {
              const sure = await ask({
                title: "Discard this meeting text?",
                text: "It is only on this device, so it cannot be brought back.",
                yes: "Discard",
                no: "Keep it",
                danger: true,
              });
              if (!sure) return;
              clearMeetingDraft();
              setDraft(null);
            }}
            className="button"
          >
            Discard
          </button>
        </div>
      ) : null}

      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
        {found.slice(0, limit).map((note) => (
          <button
            key={note.id}
            type="button"
            onClick={() => onOpen(note.id)}
            className="lift cursor-pointer rounded-3xl bg-[var(--surface)] p-5 text-left"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
              <FileText size={16} aria-hidden="true" />
              {note.kind || "Note"}
              <span className="ml-auto font-normal text-[var(--muted)]">
                {note.date}
              </span>
            </span>
            <span className="heading mt-2 block break-words text-lg font-semibold">
              {note.title}
            </span>
            <span className="mt-1 line-clamp-3 whitespace-pre-line text-sm leading-6 text-[var(--muted)]">
              {note.summary || "No summary yet"}
            </span>
            <span className="mt-3 flex flex-wrap gap-x-3 text-xs text-[var(--muted)]">
              <span>{names.get(note.project) ?? "No project"}</span>
              {note.hasBody || note.body ? <span>Full text</span> : null}
              {note.attachmentKey ? (
                <span className="flex items-center gap-1">
                  <Paperclip size={12} aria-hidden="true" />
                  {isAudio(note.attachmentName) ? "Recording" : "File"}
                </span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
      {found.length ? null : (
        <p className="py-14 text-center text-[var(--muted)]">
          {data.meetings.length
            ? "No note matches."
            : "No notes yet. Start a meeting and it is written down for you."}
        </p>
      )}
      {found.length > limit ? (
        <button
          type="button"
          onClick={() => setLimit(limit + PAGE)}
          className="button mt-5 bg-[var(--surface)]"
        >
          Show more ({found.length - limit})
        </button>
      ) : null}
    </section>
  );
}

const isAudio = (name = "") => /\.(webm|mp3|m4a|wav|ogg)$/i.test(name);

const aiProblems = {
  off: "AI is switched off until an administrator adds the key.",
  limit: "You have used today’s 30 AI drafts. Try again tomorrow.",
  failed: "The summary could not be written. Please try again.",
};

/** Opens a saved note, or a new one with a meeting's text already in it. */
export function NoteDialog({
  note,
  ...rest
}: {
  note?: Note;
  draft?: MeetingDraft;
  projects: Project[];
  today: string;
  aiReady: boolean;
  onClose: () => void;
}) {
  const { readNote } = useHubActions();
  const id = note?.hasBody ? note.id : undefined;
  const [body, setBody] = useState<string | null | undefined>(
    id ? undefined : (note?.body ?? ""),
  );
  useEffect(() => {
    if (!id) return;
    let open = true;
    readNote(id)
      .catch(() => null)
      .then((text) => {
        if (open)
          setBody((current) => (current === undefined ? text : current));
      });
    return () => {
      open = false;
    };
  }, [id, readNote]);

  if (typeof body === "string")
    return <NoteEditor note={note} body={body} {...rest} />;
  return (
    <Dialog title={note?.title} wide onClose={rest.onClose}>
      <p role="status" className="py-10 text-center text-[var(--muted)]">
        {body === null
          ? "The full text did not load. Close this and try again."
          : "Opening…"}
      </p>
    </Dialog>
  );
}

function NoteEditor({
  note,
  body,
  draft,
  projects,
  today,
  aiReady,
  onClose,
}: {
  note?: Note;
  body: string;
  draft?: MeetingDraft;
  projects: Project[];
  today: string;
  aiReady: boolean;
  onClose: () => void;
}) {
  const [changed, setChanged] = useState(Boolean(draft));
  return (
    <Dialog
      title={note ? note.title : draft ? "Check the meeting note" : "New note"}
      wide
      guard={changed}
      onClose={onClose}
    >
      <div className="mt-4">
        <NoteForm
          note={note}
          body={body}
          draft={draft}
          projects={projects}
          today={today}
          aiReady={aiReady}
          onChange={() => setChanged(true)}
          onSaved={onClose}
        />
      </div>
    </Dialog>
  );
}

export function NoteForm({
  note,
  body = "",
  draft,
  projects,
  today,
  aiReady,
  onChange,
  onSaved,
}: {
  note?: Note;
  body?: string;
  draft?: MeetingDraft;
  projects: Project[];
  today: string;
  aiReady: boolean;
  onChange?: () => void;
  onSaved: () => void;
}) {
  const short = useShortName();
  const { saveNote, draftNote, upload, sample } = useHubActions();
  const { save, remove, saving, message, setMessage } = useSave(() => {
    if (draft) clearMeetingDraft();
    onSaved();
  });
  const [seen] = useState(note?.updatedAt);
  const [form, setForm] = useState({
    title: note?.title ?? draft?.title ?? "",
    project: note?.project ?? draft?.project ?? "",
    date: note?.date ?? draft?.date ?? today,
    kind: note?.kind ?? "Project meeting",
    source: note?.source ?? "In person",
    with: note?.with ?? "",
    summary: note?.summary ?? "",
    body: draft?.text.trim() ?? body,
    attachmentKey: note?.attachmentKey ?? draft?.file?.key ?? "",
    attachmentName:
      note?.attachmentName ?? (draft?.file ? draft.file.name : ""),
  });
  const [uploading, setUploading] = useState(false);
  const [writing, startWriting] = useTransition();
  const set = (change: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...change }));
    onChange?.();
  };
  const file = form.attachmentKey
    ? { name: form.attachmentName || "Attachment", key: form.attachmentKey }
    : null;

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save(() => saveNote({ ...form, id: note?.id, seen }));
      }}
    >
      {draft && !draft.text.trim() ? (
        <p className="rounded-2xl bg-[var(--soon-soft)] px-4 py-3 text-sm text-[var(--soon)]">
          No words were heard. Check that the right microphone is chosen in the
          browser. You can still write the note by hand.
        </p>
      ) : null}
      <TextField
        label="Title"
        required
        value={form.title}
        onChange={(title) => set({ title })}
        maxLength={180}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Project"
          value={form.project}
          onChange={(project) => set({ project })}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
          empty="No project"
        />
        <TextField
          label="Date"
          type="date"
          required
          value={form.date}
          onChange={(date) => set({ date })}
        />
        <SelectField
          label="Kind"
          value={form.kind}
          onChange={(kind) => set({ kind })}
          options={noteKinds}
        />
        <SelectField
          label="Place"
          value={form.source}
          onChange={(source) => set({ source })}
          options={notePlaces}
        />
      </div>
      <TextField
        label="People or partner"
        value={form.with}
        onChange={(value) => set({ with: value })}
        maxLength={400}
      />
      <div>
        <TextField
          label="Summary"
          rows={form.summary.length > 300 ? 9 : 4}
          value={form.summary}
          onChange={(summary) => set({ summary })}
          maxLength={6000}
        />
        {aiReady && !sample ? (
          <button
            type="button"
            disabled={writing || form.body.trim().length < 20}
            onClick={() =>
              startWriting(async () => {
                const result = await draftNote(form.body).catch(
                  () => ({ ok: false, error: "failed" }) as const,
                );
                if (!result.ok) setMessage(aiProblems[result.error]);
                else
                  set({
                    summary: form.summary.trim()
                      ? `${form.summary.trim()}\n\n${result.text}`
                      : result.text,
                  });
              })
            }
            className="mt-2 flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--accent)] disabled:opacity-50"
          >
            <Sparkles size={16} aria-hidden="true" />
            {writing
              ? "Writing…"
              : "Draft it with AI (sends the full text to Anthropic)"}
          </button>
        ) : null}
      </div>
      <TextField
        label="Full text"
        rows={10}
        value={form.body}
        onChange={(value) => set({ body: value })}
        maxLength={120_000}
      />
      {file ? (
        <div className="rounded-2xl bg-[var(--sunk)] p-4 text-sm">
          {isAudio(file.name) ? (
            // biome-ignore lint/a11y/useMediaCaption: the full text is above
            <audio
              controls
              preload="none"
              src={fileHref(file)}
              className="mb-3 w-full"
            />
          ) : null}
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={fileHref(file)}
              target="_blank"
              rel="noreferrer"
              className="flex min-w-0 items-center gap-2 font-semibold text-[var(--accent)]"
            >
              <Paperclip size={16} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-all">Download {file.name}</span>
            </a>
            <button
              type="button"
              onClick={() => set({ attachmentKey: "", attachmentName: "" })}
              className="cursor-pointer font-semibold text-[var(--critical)]"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div>
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-[var(--muted)] px-4 text-sm font-semibold focus-within:outline-3 focus-within:outline-[var(--accent)]">
            <Paperclip size={16} aria-hidden="true" />
            {uploading ? "Uploading…" : "Attach a file or recording"}
            <input
              type="file"
              disabled={uploading}
              accept=".docx,.pdf,.vtt,.srt,.txt,.md,.mp3,.m4a,.wav,.webm,.xlsx,.pptx,.csv,.png,.jpg,.jpeg,.webp"
              className="sr-only"
              onChange={async (event) => {
                const chosen = event.target.files?.[0];
                if (!chosen) return;
                setUploading(true);
                setMessage("");
                try {
                  const saved = await upload(chosen);
                  set({
                    attachmentKey: saved.key ?? "",
                    attachmentName: saved.name,
                  });
                } catch (error) {
                  setMessage(
                    error instanceof Error && error.message === "too_large"
                      ? tooLarge
                      : "The file did not upload. Try again.",
                  );
                }
                setUploading(false);
              }}
            />
          </label>
          <p className="mt-2 text-sm text-[var(--muted)]">{uploadHint}</p>
        </div>
      )}
      {note?.updatedBy || note?.authorName ? (
        <p className="text-xs text-[var(--muted)]">
          {[
            note.authorName ? `Added by ${short(note.authorName)}` : "",
            note.updatedBy
              ? `last saved by ${short(note.updatedBy)}, ${note.updatedAt?.slice(0, 10)}`
              : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      ) : null}
      <FormEnd
        label="Save note"
        saving={saving || uploading}
        message={message}
        onDelete={
          note ? () => remove("note", note.id, note.title, onSaved) : undefined
        }
      />
    </form>
  );
}
