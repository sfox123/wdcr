"use client";

import {
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  House,
  type LucideIcon,
  NotebookPen,
  Package,
  Plus,
  Search,
  Sparkles,
  SquareKanban,
  StickyNote,
  Users,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { AiSummary } from "@/components/ai-summary";
import { Avatar, AvatarProvider } from "@/components/avatar";
import { Board } from "@/components/board";
import { Calendar } from "@/components/calendar";
import { Dialog } from "@/components/dialog";
import { useHubActions } from "@/components/hub-actions";
import { Logo } from "@/components/logo";
import { Overview } from "@/components/overview";
import { ProfileDialog } from "@/components/profile-dialog";
import { Whiteboard } from "@/components/whiteboard";
import { WorkPanel } from "@/components/work-panel";
import type { HubExport } from "@/lib/data";
import { daysBetween } from "@/lib/dates";
import { displayName, samePerson } from "@/lib/people";
import {
  type Stage,
  stageLabel,
  stages,
  type WorkItem,
  workItems,
} from "@/lib/work";

export type View =
  | "overview"
  | "board"
  | "calendar"
  | "projects"
  | "deliverables"
  | "notes"
  | "people"
  | "whiteboard";

const nav: Array<{ id: View; label: string; icon: LucideIcon }> = [
  { id: "overview", label: "Overview", icon: House },
  { id: "board", label: "Board", icon: SquareKanban },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "whiteboard", label: "Whiteboard", icon: StickyNote },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "deliverables", label: "Deliverables", icon: Package },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "people", label: "People", icon: Users },
];

export function Dashboard({
  data,
  today,
  userName,
  userEmail,
  initialView = "overview",
  initialItem,
  isAdmin = false,
  aiReady = false,
}: {
  data: HubExport;
  today: string;
  userName: string;
  userEmail: string;
  initialView?: View;
  initialItem?: string;
  isAdmin?: boolean;
  aiReady?: boolean;
}) {
  const { home, sample } = useHubActions();
  const [view, setView] = useState<View>(initialView);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [open, setOpen] = useState<{ key: string; stage?: Stage } | null>(
    initialItem ? { key: initialItem } : null,
  );

  useEffect(() => {
    const saved = localStorage.getItem("wdcr-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    const next = saved === "dark" || saved === "light" ? saved : preferred;
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("wdcr-theme", next);
  };

  const show = (next: View, key?: string, stage?: Stage) => {
    setView(next);
    setOpen(key ? { key, stage } : null);
    window.history.replaceState(
      null,
      "",
      `${home}?view=${next}${key ? `&item=${encodeURIComponent(key)}` : ""}`,
    );
  };

  const name = displayName(userName);
  const actor = { name: userName, email: userEmail, isAdmin };
  const items = workItems(data);
  const avatars = new Map(
    (data.avatars ?? []).map((item) => [item.person, item.seed]),
  );
  const searchable = ["board", "calendar", "deliverables"].includes(view);
  const openItem = items.find((item) => item.key === open?.key);

  return (
    <AvatarProvider value={avatars}>
      <div className="lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)]">
        <div className="fixed inset-x-0 bottom-0 z-20 p-3 lg:sticky lg:inset-auto lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:items-center lg:overflow-y-auto lg:py-6">
          <div className="mb-5 hidden lg:block">
            <Logo size={48} />
          </div>
          <nav
            aria-label="Main navigation"
            className="mx-auto flex max-w-lg justify-between rounded-3xl bg-[var(--surface)] p-1.5 shadow-lg lg:mx-0 lg:flex-col lg:gap-1 lg:shadow-none"
          >
            {nav.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={`${home}?view=${id}`}
                onClick={(event) => {
                  event.preventDefault();
                  show(id);
                }}
                aria-current={view === id ? "page" : undefined}
                className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10px] font-medium lg:w-19 lg:flex-none lg:py-2.5 lg:text-[11px] ${
                  view === id
                    ? "bg-[var(--pop)] text-[var(--on-pop)]"
                    : "text-[var(--muted)] hover:bg-[var(--sunk)]"
                }`}
              >
                <Icon size={20} aria-hidden="true" />
                <span className={view === id ? "" : "sr-only sm:not-sr-only"}>
                  {label}
                </span>
              </a>
            ))}
          </nav>
        </div>

        <main className="min-w-0 px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pl-2 lg:pr-8">
          <header className="flex items-center gap-3">
            <span className="lg:hidden">
              <Logo size={42} />
            </span>
            <form
              className="relative min-w-0 flex-1 sm:max-w-sm"
              onSubmit={(event) => {
                event.preventDefault();
                if (!searchable) show("board");
              }}
            >
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search work by title, owner or project"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search work…"
                className="field rounded-full! border-transparent! pl-11!"
              />
            </form>
            {sample ? (
              <span className="ml-auto" />
            ) : (
              <a
                href="/quick"
                aria-label="Quick add"
                className="ml-auto flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--pop)] px-3 text-sm font-semibold text-[var(--on-pop)] sm:px-5"
              >
                <Plus size={19} aria-hidden="true" />
                <span className="hidden sm:inline">Quick add</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label={`Your profile, ${name}`}
              className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--surface)] p-1.5 text-sm font-medium md:pr-4"
            >
              <Avatar name={name} size={32} />
              <span className="hidden md:inline">{name}</span>
            </button>
          </header>
          {sample ? (
            <p className="mt-4 rounded-2xl bg-[var(--soon-soft)] px-4 py-3 text-sm text-[var(--soon)]">
              <strong>Sample data.</strong> These people and projects are
              invented. Try anything, nothing is saved.{" "}
              <a href="/" className="font-semibold underline">
                Go to the real hub
              </a>
            </p>
          ) : null}
          <h1 className="heading mt-7 text-2xl font-semibold sm:text-3xl">
            {view === "overview"
              ? `Hi, ${name.split(" ")[0]}!`
              : nav.find((item) => item.id === view)?.label}
          </h1>

          {view === "overview" ? (
            <Overview
              data={data}
              today={today}
              userName={userName}
              onOpen={show}
            />
          ) : null}
          {view === "board" ? (
            <Board
              items={items}
              actor={actor}
              today={today}
              query={query}
              onOpen={(key, stage) => show("board", key, stage)}
            />
          ) : null}
          {view === "calendar" ? (
            <Calendar
              data={data}
              items={items}
              today={today}
              query={query}
              actor={actor}
              onOpen={(next, key) =>
                next === "board" ? show("calendar", key) : show(next)
              }
            />
          ) : null}
          {view === "whiteboard" ? (
            <Whiteboard ideas={data.ideas ?? []} actor={actor} />
          ) : null}
          {view === "projects" ? (
            <Projects data={data} today={today} aiReady={aiReady} />
          ) : null}
          {view === "deliverables" ? (
            <Deliverables
              items={items.filter(
                (item) =>
                  item.kind === "deliverable" &&
                  `${item.title} ${item.owner} ${item.project?.name ?? ""}`
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              )}
              onOpen={(key) => show("deliverables", key)}
            />
          ) : null}
          {view === "notes" ? <Notes data={data} /> : null}
          {view === "people" ? (
            <People
              data={data}
              items={items}
              today={today}
              aiReady={aiReady}
              onOpen={(key) => show("people", key)}
            />
          ) : null}
          <footer className="mt-12 text-sm text-[var(--muted)]">
            Developed by Giriraj Amarnath, IWMI
          </footer>
        </main>
      </div>

      {openItem ? (
        <WorkPanel
          key={openItem.key}
          item={openItem}
          actor={actor}
          wantedStage={open?.stage}
          onClose={() => show(view)}
        />
      ) : null}
      {profileOpen ? (
        <ProfileDialog
          name={name}
          email={userEmail}
          isAdmin={isAdmin}
          theme={theme}
          onTheme={toggleTheme}
          onClose={() => setProfileOpen(false)}
        />
      ) : null}
    </AvatarProvider>
  );
}

function Projects({
  data,
  today,
  aiReady,
}: {
  data: HubExport;
  today: string;
  aiReady: boolean;
}) {
  if (!data.projects.length) return <EmptyState label="No projects yet." />;
  return (
    <section className="mt-6 grid items-start gap-4 md:grid-cols-2">
      {data.projects.map((project) => (
        <ProjectCard
          key={project.id}
          project={project}
          today={today}
          deliverables={data.deliverables.filter(
            (deliverable) => deliverable.project === project.id,
          )}
          summary={
            <AiSummary
              data={data}
              kind="project"
              subject={project.id}
              ready={aiReady}
            />
          }
        />
      ))}
    </section>
  );
}

function ProjectCard({
  project,
  deliverables,
  today,
  summary,
}: {
  project: HubExport["projects"][number];
  deliverables: HubExport["deliverables"];
  today: string;
  summary: ReactNode;
}) {
  const { start, end } = project;
  // Leaves room after the end marker for work due later than the project ends.
  const place = (day: string) =>
    start && end
      ? Math.max(
          0,
          Math.min(
            100,
            (daysBetween(start, day) / Math.max(daysBetween(start, end), 1)) *
              90,
          ),
        )
      : 0;
  const dated = deliverables.filter((item) => item.due);
  const lateCount = dated.filter((item) => end && item.due > end).length;

  return (
    <article className="rounded-3xl bg-[var(--surface)] p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="heading text-xl font-semibold">{project.name}</h2>
        <span className="shrink-0 rounded-full bg-[var(--tint-sky)] px-3 py-1 text-xs font-medium">
          {project.status || "Status not set"}
        </span>
      </div>
      <p className="mt-2 leading-7 text-[var(--muted)]">
        {project.description || "Description not set"}
      </p>
      <p className="mt-4 flex items-center gap-2 text-sm">
        <Avatar name={project.lead ?? ""} size={30} />
        {project.lead ? `Led by ${project.lead}` : "Project lead not set"}
      </p>
      <div className="mt-6 rounded-2xl bg-[var(--sunk)] p-4">
        <div className="flex justify-between text-sm">
          <span className="font-medium">Timeline</span>
          <span className="text-[var(--muted)]">
            {deliverables.length}{" "}
            {deliverables.length === 1 ? "deliverable" : "deliverables"}
          </span>
        </div>
        {start && end ? (
          <>
            <div className="relative mt-4 h-2.5 rounded-full bg-[var(--accent-soft)]">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]"
                style={{ width: `${Math.min(place(today), 90)}%` }}
              />
              <span
                title={`Project ends ${end}`}
                className="absolute -inset-y-1 left-[90%] w-0.5 bg-[var(--text)]"
              />
              {dated.map((item) => (
                <span
                  key={item.id}
                  title={`${item.title} · due ${item.due}`}
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--surface)] bg-[#d9822b]"
                  style={{ left: `${place(item.due)}%` }}
                />
              ))}
            </div>
            <div className="mt-3 flex justify-between text-xs text-[var(--muted)]">
              <span>Starts {start}</span>
              <span>Ends {end}</span>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-[var(--muted)]">
            Start: {start || "Not set"} · End: {end || "Not set"}
          </p>
        )}
        {lateCount ? (
          <p className="mt-3 text-sm font-medium text-[var(--soon)]">
            {lateCount} due after the project ends. Check the dates.
          </p>
        ) : null}
      </div>
      {summary}
    </article>
  );
}

function Deliverables({
  items,
  onOpen,
}: {
  items: WorkItem[];
  onOpen: (key: string) => void;
}) {
  return (
    <section className="mt-6 overflow-hidden rounded-3xl bg-[var(--surface)]">
      {items.length ? (
        items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onOpen(item.key)}
            className="flex w-full cursor-pointer flex-col gap-3 border-b border-[var(--line)] p-5 text-left last:border-0 hover:bg-[var(--sunk)] sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="min-w-0">
              <span className="heading block text-xl font-semibold">
                {item.title}
              </span>
              <span className="mt-1 block text-sm text-[var(--muted)]">
                {item.project?.name ?? "No project"} ·{" "}
                {item.owner || "Owner not set"} · Due {item.due || "Not set"}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-3 text-sm font-semibold">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full"
                style={{
                  background: stages.find((stage) => stage.id === item.stage)
                    ?.color,
                }}
              />
              {stageLabel(item.stage)} · {item.progress}%
            </span>
          </button>
        ))
      ) : (
        <EmptyState label="No deliverables to show." />
      )}
    </section>
  );
}

function Notes({ data }: { data: HubExport }) {
  const newest = data.meetings.toSorted((a, b) => b.date.localeCompare(a.date));
  return (
    <section className="mt-6 grid items-start gap-5 lg:grid-cols-2">
      {newest.map((note) => (
        <article key={note.id} className="rounded-3xl bg-[var(--surface)] p-6">
          <div className="flex items-center gap-3 text-sm font-semibold text-[var(--accent)]">
            <FileText size={16} /> {note.kind}
          </div>
          <h2 className="heading mt-4 text-2xl font-semibold">{note.title}</h2>
          <p className="mt-3 leading-7 text-[var(--muted)]">{note.summary}</p>
          {note.body ? (
            <details className="mt-4 rounded-2xl bg-[var(--sunk)] p-4">
              <summary className="cursor-pointer text-sm font-semibold">
                Full transcript / notes
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[var(--muted)]">
                {note.body}
              </p>
            </details>
          ) : null}
          {note.attachmentName ? (
            <p className="mt-4 text-sm font-semibold text-[var(--accent)]">
              Attachment: {note.attachmentName}
            </p>
          ) : null}
          <p className="mt-5 text-xs text-[var(--muted)]">
            {note.date} · {note.source}
          </p>
        </article>
      ))}
    </section>
  );
}

function People({
  data,
  items,
  today,
  aiReady,
  onOpen,
}: {
  data: HubExport;
  items: WorkItem[];
  today: string;
  aiReady: boolean;
  onOpen: (key: string) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const openWork = (person: string) =>
    items.filter(
      (item) => item.stage !== "done" && samePerson(item.owner, person),
    );
  const events = (data.events ?? [])
    .filter(
      (event) =>
        event.end >= today &&
        event.people.some((person) => samePerson(person, chosen ?? "")),
    )
    .sort((a, b) => a.start.localeCompare(b.start));

  return (
    <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {data.config.team.members.map((person) => {
        const count = openWork(person).length;
        return (
          <article key={person}>
            <button
              type="button"
              onClick={() => setChosen(person)}
              className="lift w-full cursor-pointer rounded-3xl bg-[var(--surface)] p-6 text-center"
            >
              <span className="flex justify-center">
                <Avatar name={person} size={84} />
              </span>
              <span className="heading mt-4 block font-semibold">{person}</span>
              <span className="mt-1 block text-sm text-[var(--muted)]">
                {count
                  ? `${count} open ${count === 1 ? "item" : "items"}`
                  : "No open items"}
              </span>
            </button>
          </article>
        );
      })}
      {chosen ? (
        <Dialog
          title={
            <span className="flex items-center gap-3">
              <Avatar name={chosen} size={48} />
              {chosen}
            </span>
          }
          onClose={() => setChosen(null)}
        >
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
                      onOpen(item.key);
                    }}
                    className="w-full cursor-pointer rounded-2xl bg-[var(--sunk)] p-3 text-left text-sm"
                  >
                    <span className="block font-semibold">{item.title}</span>
                    <span className="text-[var(--muted)]">
                      {stageLabel(item.stage)} · {item.progress}% · Due{" "}
                      {item.due || "Not set"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">No open items.</p>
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
        </Dialog>
      ) : null}
    </section>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="grid min-h-48 place-items-center p-8 text-center">
      <div>
        <Sparkles className="mx-auto text-[var(--accent)]" aria-hidden="true" />
        <p className="mt-3 text-sm text-[var(--muted)]">{label}</p>
      </div>
    </div>
  );
}
