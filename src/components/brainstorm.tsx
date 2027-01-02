"use client";

import { ArrowLeft, Pencil, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import type { SaveState } from "@/components/drawing";
import { ask } from "@/components/feedback";
import { FormEnd, SelectField, TextField } from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { useSave } from "@/components/record-forms";
import { Whiteboard } from "@/components/whiteboard";
import type { BoardSession, HubExport } from "@/lib/data";
import { displayName } from "@/lib/people";
import type { Project } from "@/lib/records";
import { canManage } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const Drawing = dynamic(
  () => {
    // The drawing fonts come from this site, not from another server.
    Object.assign(window, { EXCALIDRAW_ASSET_PATH: "/excalidraw/" });
    return import("@/components/drawing");
  },
  {
    ssr: false,
    loading: () => (
      <p className="grid flex-1 place-items-center text-[var(--muted)]">
        Opening the whiteboard…
      </p>
    ),
  },
);

export type NewSession = { title?: string; project?: string };

/** Saved brainstorms, and the wall of loose ideas they often start from. */
export function Brainstorms({
  data,
  actor,
  onOpen,
  onNew,
  onMakeTask,
}: {
  data: HubExport;
  actor: Actor;
  onOpen: (id: string) => void;
  onNew: (start: NewSession) => void;
  onMakeTask: (title: string) => void;
}) {
  const [wall, setWall] = useState(false);
  const names = new Map(data.projects.map(({ id, name }) => [id, name]));
  const sessions = (data.sessions ?? []).toSorted((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
  return (
    <section className="mt-6">
      <fieldset className="flex w-fit rounded-full bg-[var(--surface)] p-1">
        <legend className="sr-only">What to show</legend>
        {[
          { label: "Brainstorms", on: false },
          { label: "Idea wall", on: true },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={wall === option.on}
            onClick={() => setWall(option.on)}
            className={`min-h-10 cursor-pointer rounded-full px-5 text-sm font-semibold ${wall === option.on ? "bg-[var(--pop)] text-[var(--on-pop)]" : ""}`}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      {wall ? (
        <Whiteboard
          ideas={data.ideas ?? []}
          actor={actor}
          onBrainstorm={(title) => onNew({ title })}
          onMakeTask={onMakeTask}
        />
      ) : (
        <>
          <p className="mt-4 text-sm text-[var(--muted)]">
            Start with one idea, then add notes, draw and connect things
            together. Everyone in the same brainstorm sees the changes within a
            few seconds, and it saves itself.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <button
              type="button"
              onClick={() => onNew({})}
              className="dots grid min-h-40 cursor-pointer place-items-center rounded-3xl border-2 border-dashed border-[var(--accent)] font-semibold text-[var(--accent)]"
            >
              <span className="flex items-center gap-2 rounded-full bg-[var(--background)] px-4 py-2">
                <Plus size={19} aria-hidden="true" />
                New brainstorm
              </span>
            </button>
            {sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => onOpen(session.id)}
                className="lift flex min-h-40 cursor-pointer flex-col rounded-3xl bg-[var(--surface)] p-5 text-left"
              >
                <span className="heading break-words text-lg font-semibold">
                  {session.title}
                </span>
                <span className="mt-1 text-sm text-[var(--muted)]">
                  {names.get(session.project) ?? "No project"}
                </span>
                <span className="mt-auto flex w-full items-center pt-4 text-xs text-[var(--muted)]">
                  <span className="flex -space-x-2">
                    {session.people.slice(0, 5).map((name) => (
                      <span
                        key={name}
                        title={name}
                        className="rounded-full ring-2 ring-[var(--surface)]"
                      >
                        <Avatar name={name} size={26} />
                      </span>
                    ))}
                  </span>
                  <span className="ml-auto">
                    Changed {session.updatedAt.slice(0, 10)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function SessionDialog({
  session,
  start,
  projects,
  onSaved,
  onDeleted,
  onClose,
}: {
  session?: BoardSession;
  start?: NewSession;
  projects: Project[];
  onSaved: (id: string) => void;
  onDeleted?: () => void;
  onClose: () => void;
}) {
  const { saveSession } = useHubActions();
  const { save, remove, saving, message } = useSave(onSaved);
  const [title, setTitle] = useState(session?.title ?? start?.title ?? "");
  const [project, setProject] = useState(
    session?.project ?? start?.project ?? "",
  );
  return (
    <Dialog
      title={session ? "Brainstorm details" : "New brainstorm"}
      onClose={onClose}
    >
      <form
        className="mt-4 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save(() => saveSession({ id: session?.id, title, project }));
        }}
      >
        <TextField
          label="The idea or question"
          required
          value={title}
          onChange={setTitle}
          maxLength={180}
        />
        <SelectField
          label="Project"
          value={project}
          onChange={setProject}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
          empty="No project"
        />
        <FormEnd
          label={session ? "Save" : "Open the whiteboard"}
          saving={saving}
          message={message}
          onDelete={
            session && onDeleted
              ? () => remove("session", session.id, session.title, onDeleted)
              : undefined
          }
        />
      </form>
    </Dialog>
  );
}

const states: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  failed: "Not saved. Trying again…",
  full: "This board is full. Delete some drawings or start a new one.",
};

/** One brainstorm, filling the screen. */
export function SessionPage({
  session,
  data,
  actor,
  theme,
  onClose,
}: {
  session: BoardSession;
  data: HubExport;
  actor: Actor;
  theme: "light" | "dark";
  onClose: () => void;
}) {
  const [state, setState] = useState<SaveState>("saving");
  const [editing, setEditing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const flush = useRef<(() => Promise<boolean>) | null>(null);
  const project = data.projects.find((item) => item.id === session.project);
  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[var(--surface)]">
      <header className="flex items-center gap-2 border-b border-[var(--line)] px-3 py-2">
        <button
          type="button"
          disabled={leaving}
          onClick={async () => {
            setLeaving(true);
            const saved = await (flush.current?.() ?? true);
            setLeaving(false);
            if (
              saved ||
              (await ask({
                title: "Leave without saving?",
                text: "The last changes to this board are not saved yet.",
                yes: "Leave anyway",
                no: "Stay here",
              }))
            )
              onClose();
          }}
          className="button flex shrink-0 items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          {leaving ? "Saving…" : "Done"}
        </button>
        <div className="min-w-0 flex-1 px-1">
          <h1 className="heading truncate font-semibold">{session.title}</h1>
          <p className="truncate text-xs text-[var(--muted)]">
            {project ? `${project.name} · ` : ""}
            <span
              role="status"
              className={
                state === "failed" || state === "full"
                  ? "font-semibold text-[var(--critical)]"
                  : ""
              }
            >
              {states[state]}
            </span>
          </p>
        </div>
        <span className="hidden -space-x-2 sm:flex">
          {session.people.map((name) => (
            <span
              key={name}
              title={name}
              className="rounded-full ring-2 ring-[var(--surface)]"
            >
              <Avatar name={name} size={28} />
            </span>
          ))}
        </span>
        {canManage(session, actor) ? (
          <button
            type="button"
            aria-label="Edit brainstorm details"
            onClick={() => setEditing(true)}
            className="icon-button shrink-0"
          >
            <Pencil size={17} aria-hidden="true" />
          </button>
        ) : null}
      </header>
      <Drawing
        id={session.id}
        author={displayName(actor.name)}
        theme={theme}
        onState={setState}
        flush={flush}
      />
      {editing ? (
        <SessionDialog
          session={session}
          projects={data.projects}
          onSaved={() => setEditing(false)}
          onDeleted={onClose}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </div>
  );
}
