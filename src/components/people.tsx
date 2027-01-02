"use client";

import { Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { AiSummary } from "@/components/ai-summary";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { FormEnd, TextField } from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { useSave } from "@/components/record-forms";
import { placeOf } from "@/lib/countries";
import type { HubExport, Profile } from "@/lib/data";
import { samePerson } from "@/lib/people";
import { projectsOf } from "@/lib/project-list";
import {
  daysOf,
  editsProfile,
  type Saved,
  sumDays,
  YEAR_DAYS,
} from "@/lib/records";
import { type Actor, stageLabel, type WorkItem, worksOn } from "@/lib/work";

/** Neighbouring bars differ in colour; the text beside them names each one. */
const shades = [
  "#0b7a75",
  "#e0a100",
  "#6a55e0",
  "#d9634c",
  "#2b8fc4",
  "#7a8b3c",
];

export function People({
  data,
  items,
  today,
  query,
  actor,
  aiReady,
  onOpenWork,
  onOpenProject,
}: {
  data: HubExport;
  items: WorkItem[];
  today: string;
  query: string;
  actor: Actor;
  aiReady: boolean;
  onOpenWork: (key: string) => void;
  onOpenProject: (id: string) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const names = new Map(data.projects.map(({ id, name }) => [id, name]));
  const profileOf = (person: string) =>
    data.profiles?.find((profile) => samePerson(profile.person, person));
  const openWork = (person: string) =>
    items.filter((item) => item.stage !== "done" && worksOn(item, person));
  const time = (profile?: Profile) =>
    (profile?.time ?? []).map((row, index) => ({
      project: row.project,
      days: daysOf(row),
      name: row.project
        ? (names.get(row.project) ?? "Deleted project")
        : row.label,
      color: shades[index % shades.length],
    }));
  const team = data.config.team.members.filter((person) =>
    [
      person,
      profileOf(person)?.title,
      ...projectsOf(data, person).flatMap((project) => [
        project.name,
        placeOf(project),
      ]),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const show = (person: string, edit: boolean) => {
    setChosen(person);
    setEditing(edit);
  };
  const profile = chosen ? profileOf(chosen) : undefined;
  const events = (data.events ?? [])
    .filter(
      (event) =>
        event.end >= today &&
        event.people.some((person) => samePerson(person, chosen ?? "")),
    )
    .sort((a, b) => a.start.localeCompare(b.start));

  return (
    <section className="mt-6">
      <p className="text-sm text-[var(--muted)]">
        Everyone keeps their own title and staff days up to date. Press{" "}
        <strong>Edit</strong> on your card.
      </p>
      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {team.map((person) => {
          const own = profileOf(person);
          const rows = time(own);
          const projects = projectsOf(data, person);
          const count = openWork(person).length;
          const unplanned = projects.filter(
            (project) =>
              project.status !== "Completed" &&
              !rows.some((row) => row.project === project.id),
          );
          return (
            <article
              key={person}
              className="rounded-3xl bg-[var(--surface)] p-5"
            >
              <div className="flex items-center gap-4">
                <Avatar name={person} size={64} />
                <div className="min-w-0 flex-1">
                  <h2 className="heading break-words font-semibold">
                    {person}
                  </h2>
                  <p className="text-sm text-[var(--muted)]">
                    {own?.title || "Title not set"}
                  </p>
                </div>
                {editsProfile(person, actor) ? (
                  <button
                    type="button"
                    onClick={() => show(person, true)}
                    aria-label={`Edit ${person}`}
                    className="flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-full bg-[var(--sunk)] px-3.5 text-sm font-semibold"
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </button>
                ) : null}
              </div>
              <h3 className="mt-5 text-sm font-semibold">Staff time</h3>
              {rows.length ? (
                <TimeRows rows={rows} onOpenProject={onOpenProject} />
              ) : (
                <p className="mt-1 text-sm text-[var(--muted)]">Not set</p>
              )}
              {unplanned.length ? (
                <>
                  <h3 className="mt-4 text-sm font-semibold">
                    {rows.length ? "Also on" : "Projects"}
                  </h3>
                  <ul className="mt-1.5 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto text-sm">
                    {unplanned.map((project) => (
                      <li key={project.id}>
                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="min-h-9 cursor-pointer rounded-2xl bg-[var(--sunk)] px-3 py-1.5 text-left hover:underline"
                        >
                          {project.name}
                          {samePerson(project.lead, person) ? " (lead)" : ""}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => show(person, false)}
                className="mt-4 min-h-11 w-full cursor-pointer rounded-2xl border border-[var(--line)] text-sm font-semibold hover:bg-[var(--sunk)]"
              >
                {count
                  ? `See ${count} open ${count === 1 ? "item" : "items"}`
                  : "Open profile"}
              </button>
            </article>
          );
        })}
      </div>
      {team.length ? null : (
        <p className="py-12 text-center text-[var(--muted)]">
          Nobody matches this search.
        </p>
      )}

      {chosen ? (
        <Dialog
          title={
            <span className="flex items-center gap-3">
              <Avatar name={chosen} size={48} />
              <span>
                {chosen}
                <span className="block text-sm font-normal text-white/80">
                  {profile?.title || "Title not set"}
                </span>
              </span>
            </span>
          }
          guard={editing}
          onClose={() => setChosen(null)}
        >
          {editing ? (
            <ProfileForm
              person={chosen}
              profile={profile}
              data={data}
              onDone={() => setChosen(null)}
            />
          ) : (
            <>
              <AiSummary
                data={data}
                kind="person"
                subject={chosen}
                ready={aiReady}
              />
              <h3 className="mt-5 font-semibold">Open work</h3>
              {openWork(chosen).length ? (
                <ul className="mt-2 space-y-2">
                  {openWork(chosen).map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => {
                          setChosen(null);
                          onOpenWork(item.key);
                        }}
                        className="w-full cursor-pointer rounded-2xl bg-[var(--sunk)] p-3 text-left text-sm"
                      >
                        <span className="block font-semibold">
                          {item.title}
                        </span>
                        <span className="text-[var(--muted)]">
                          {item.project ? `${item.project.name} · ` : ""}
                          {stageLabel(item.stage)} · {item.progress}% · Due{" "}
                          {item.due || "Not set"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-[var(--muted)]">
                  No open items.
                </p>
              )}
              {events.length ? (
                <>
                  <h3 className="mt-5 font-semibold">Going to</h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {events.map((event) => (
                      <li key={event.id}>
                        {event.title} · {event.start}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </>
          )}
        </Dialog>
      ) : null}
    </section>
  );
}

/** So someone on ten projects does not stretch the page. */
const SHOWN = 5;
const inDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

function TimeRows({
  rows,
  onOpenProject,
}: {
  rows: Array<{
    project: string;
    name: string;
    days: number;
    color: string;
  }>;
  onOpenProject: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  const total = sumDays(rows);
  const largest = rows.toSorted((a, b) => b.days - a.days);
  return (
    <>
      <div
        aria-hidden="true"
        className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-[var(--sunk)]"
      >
        {largest.map((row, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: rows have no other identity
            key={index}
            style={{
              width: `${(row.days / Math.max(total, YEAR_DAYS)) * 100}%`,
              background: row.color,
            }}
          />
        ))}
      </div>
      <ul className="mt-2 text-sm">
        {largest.slice(0, all ? undefined : SHOWN).map((row, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no other identity
          <li key={index} className="flex items-baseline gap-2 py-1">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: row.color }}
            />
            {row.project ? (
              <button
                type="button"
                onClick={() => onOpenProject(row.project)}
                className="min-w-0 flex-1 cursor-pointer break-words text-left hover:underline"
              >
                {row.name}
              </button>
            ) : (
              <span className="min-w-0 flex-1 break-words">{row.name}</span>
            )}
            <strong className="shrink-0">{inDays(row.days)}</strong>
          </li>
        ))}
      </ul>
      {rows.length > SHOWN ? (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="min-h-10 cursor-pointer text-sm font-semibold text-[var(--accent)]"
        >
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      ) : null}
      <p
        className={`text-sm ${total > YEAR_DAYS ? "font-semibold text-[var(--critical)]" : "text-[var(--muted)]"}`}
      >
        {total > YEAR_DAYS
          ? `${total} days in total, over the ${YEAR_DAYS} in a year`
          : total === YEAR_DAYS
            ? `All ${YEAR_DAYS} days planned`
            : `${total} of ${YEAR_DAYS} days planned, ${YEAR_DAYS - total} left`}
      </p>
    </>
  );
}

const NEW = "new…";
type TimeRow = {
  /** A project id, NEW, or empty for other time. */
  project: string;
  /** What other time is for, or the name of a new project. */
  label: string;
  days: number;
};

function ProfileForm({
  person,
  profile,
  data,
  onDone,
}: {
  person: string;
  profile?: Profile;
  data: HubExport;
  onDone: () => void;
}) {
  const { saveProfile, saveProject } = useHubActions();
  const { save, saving, message, setMessage } = useSave(onDone);
  const [seen] = useState(profile?.updatedAt);
  const [title, setTitle] = useState(profile?.title ?? "");
  const [time, setTime] = useState<TimeRow[]>(() =>
    profile
      ? profile.time.map((row) => ({
          project: row.project,
          label: row.label,
          days: daysOf(row),
        }))
      : // A first visit starts with the projects this person is already on.
        projectsOf(data, person)
          .filter((project) => project.status !== "Completed")
          .map((project) => ({ project: project.id, label: "", days: 0 })),
  );
  const set = (index: number, change: Partial<TimeRow>) =>
    setTime((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...change } : row)),
    );
  const total = sumDays(time);
  const projects = data.projects.toSorted((a, b) =>
    a.name.localeCompare(b.name),
  );

  /** Creates any new projects first, then saves the days against them. */
  const saveAll = async (): Promise<Saved> => {
    const rows = [...time];
    for (const [index, row] of rows.entries()) {
      if (row.project !== NEW || row.days <= 0) continue;
      const name = row.label.trim();
      const known = projects.find(
        (project) => project.name.toLowerCase() === name.toLowerCase(),
      );
      const made: Saved = known
        ? { ok: true, id: known.id }
        : await saveProject({ name, members: [person] });
      if (!made.ok) return made;
      rows[index] = { ...row, project: made.id, label: "" };
      // Trying again after a failure must not create the project twice.
      set(index, rows[index]);
    }
    return saveProfile({
      person,
      title,
      time: rows.filter((row) => row.days > 0),
      seen,
    });
  };

  return (
    <form
      className="mt-5 grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const rows = time.filter((row) => row.days > 0);
        if (
          rows.some((row) => row.project === NEW && row.label.trim().length < 2)
        )
          setMessage("Type a name for the new project.");
        else if (rows.some((row) => !row.project && !row.label.trim()))
          setMessage("Say what the other time is for, such as Leave or Admin.");
        else save(saveAll);
      }}
    >
      <TextField
        label="Title"
        placeholder="For example, Researcher"
        value={title}
        onChange={setTitle}
        maxLength={120}
      />
      <fieldset className="text-sm">
        <legend className="font-semibold">Staff time in days</legend>
        <p className="text-[var(--muted)]">
          A year has {YEAR_DAYS} working days. Rows without days are not saved.
        </p>
        <div className="mt-3 space-y-3">
          {time.map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows have no other identity
            <div key={index} className="flex flex-wrap items-center gap-2">
              <select
                aria-label={`Project ${index + 1}`}
                value={row.project}
                onChange={(event) =>
                  set(index, { project: event.target.value, label: "" })
                }
                className="field min-w-0 flex-1 basis-40"
              >
                <option value={NEW}>+ New project…</option>
                <option value="">Other time…</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
              {row.project && row.project !== NEW ? null : (
                <input
                  aria-label={
                    row.project
                      ? `Name of new project ${index + 1}`
                      : `What other time ${index + 1} is for`
                  }
                  placeholder={row.project ? "Project name" : "Leave, admin…"}
                  value={row.label}
                  maxLength={row.project ? 120 : 80}
                  onChange={(event) =>
                    set(index, { label: event.target.value })
                  }
                  className="field min-w-0 flex-1 basis-32"
                />
              )}
              <input
                type="number"
                aria-label={`Days ${index + 1}`}
                min={0}
                max={366}
                step={0.5}
                value={row.days || ""}
                placeholder="0"
                onChange={(event) =>
                  set(index, { days: Number(event.target.value) })
                }
                className="field w-22!"
              />
              <button
                type="button"
                aria-label={`Remove row ${index + 1}`}
                onClick={() => setTime(time.filter((_, i) => i !== index))}
                className="icon-button shrink-0"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              setTime([
                ...time,
                { project: projects[0]?.id ?? NEW, label: "", days: 0 },
              ])
            }
            className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 font-semibold text-[var(--accent)] hover:bg-[var(--sunk)]"
          >
            <Plus size={16} aria-hidden="true" />
            Add a row
          </button>
          <p
            role="status"
            className={`font-semibold ${total > YEAR_DAYS ? "text-[var(--critical)]" : ""}`}
          >
            Total {total} of {YEAR_DAYS} days
          </p>
        </div>
      </fieldset>
      <FormEnd
        label="Save"
        saving={saving}
        message={message}
        onCancel={onDone}
      />
    </form>
  );
}
