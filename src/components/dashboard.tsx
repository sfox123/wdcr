"use client";

import {
  BriefcaseBusiness,
  FileText,
  LogOut,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Waves,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Board } from "@/components/board";
import { Overview } from "@/components/overview";
import { WorkPanel } from "@/components/work-panel";
import type { HubExport } from "@/lib/data";
import { displayName } from "@/lib/people";
import {
  type Stage,
  stageLabel,
  stages,
  type WorkItem,
  workItems,
} from "@/lib/work";

export type View =
  "overview" | "board" | "projects" | "deliverables" | "notes" | "people";

const nav: Array<{ id: View; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "board", label: "Board" },
  { id: "projects", label: "Projects" },
  { id: "deliverables", label: "Deliverables" },
  { id: "notes", label: "Notes" },
  { id: "people", label: "People" },
];

export function Dashboard({
  data,
  today,
  userName,
  userEmail,
  initialView = "overview",
  initialItem,
  isAdmin = false,
}: {
  data: HubExport;
  today: string;
  userName: string;
  userEmail: string;
  initialView?: View;
  initialItem?: string;
  isAdmin?: boolean;
}) {
  const [view, setView] = useState<View>(initialView);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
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
      `/?view=${next}${key ? `&item=${encodeURIComponent(key)}` : ""}`,
    );
  };

  const name = displayName(userName);
  const actor = { name: userName, email: userEmail, isAdmin };
  const items = workItems(data);
  const openItem = items.find((item) => item.key === open?.key);

  return (
    <div className="min-h-screen">
      <header className="bg-[var(--rail)] text-white">
        <div className="mx-auto max-w-[90rem] px-4 sm:px-8">
          <div className="flex items-center gap-3 py-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--pop)] text-[var(--on-pop)]">
              <Waves size={22} aria-hidden="true" />
            </span>
            <p className="heading text-2xl font-bold leading-none">WDCR Hub</p>
            <div className="ml-auto flex items-center gap-2">
              <span
                title={userEmail}
                className="hidden text-sm text-white/80 md:block"
              >
                {name}
              </span>
              {isAdmin ? (
                <a
                  href="/admin"
                  aria-label="Admin"
                  title="Admin"
                  className="icon-button"
                >
                  <Settings size={18} aria-hidden="true" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={toggleTheme}
                className="icon-button"
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <a
                href="/signout"
                aria-label="Sign out"
                title="Sign out"
                className="icon-button"
              >
                <LogOut size={18} aria-hidden="true" />
              </a>
            </div>
          </div>
          <nav
            aria-label="Main navigation"
            className="-mx-4 flex overflow-x-auto px-4 sm:mx-0 sm:px-0"
          >
            {nav.map((item) => (
              <a
                key={item.id}
                href={`/?view=${item.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  show(item.id);
                }}
                aria-current={view === item.id ? "page" : undefined}
                className={`heading shrink-0 border-b-4 px-4 py-3 text-lg font-semibold ${
                  view === item.id
                    ? "border-[var(--pop)] text-white"
                    : "border-transparent text-white/75 hover:text-white"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[90rem] px-4 py-7 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="heading text-4xl font-bold sm:text-5xl">
            {view === "overview"
              ? `Hi, ${name.split(" ")[0]}!`
              : nav.find((item) => item.id === view)?.label}
          </h1>
          <div className="flex gap-3">
            {view === "board" || view === "deliverables" ? (
              <label className="relative flex-1 sm:w-72">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <span className="sr-only">Search this page</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search title, owner, project"
                  className="field pl-10"
                />
              </label>
            ) : null}
            <a
              href="/quick"
              className="button flex shrink-0 items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
            >
              <Plus size={18} aria-hidden="true" />
              Quick add
            </a>
          </div>
        </div>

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
        {view === "projects" ? <Projects data={data} /> : null}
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
        {view === "people" ? <People data={data} /> : null}
        <footer className="mt-12 text-sm text-[var(--muted)]">
          Developed by Giriraj Amarnath, IWMI
        </footer>
      </main>

      {openItem ? (
        <WorkPanel
          key={openItem.key}
          item={openItem}
          actor={actor}
          wantedStage={open?.stage}
          onClose={() => show(view)}
        />
      ) : null}
    </div>
  );
}

function Projects({ data }: { data: HubExport }) {
  return (
    <section className="mt-8 grid gap-5 md:grid-cols-2">
      {data.projects.map((project, index) => (
        <ProjectCard
          key={project.id}
          project={project}
          deliverables={data.deliverables.filter(
            (deliverable) => deliverable.project === project.id,
          )}
          index={index}
        />
      ))}
    </section>
  );
}

function ProjectCard({
  project,
  deliverables,
  index,
}: {
  project: HubExport["projects"][number];
  deliverables: HubExport["deliverables"];
  index: number;
}) {
  const start = project.start ? new Date(`${project.start}T12:00:00`) : null;
  const end = project.end ? new Date(`${project.end}T12:00:00`) : null;
  const now = new Date();
  const range =
    start && end ? Math.max(end.getTime() - start.getTime(), 1) : null;
  const elapsed =
    start && end && range
      ? Math.max(
          0,
          Math.min(100, ((now.getTime() - start.getTime()) / range) * 100),
        )
      : 0;

  return (
    <article
      className={`rounded-3xl p-6 border border-[var(--line)] ${
        index % 2 === 0 ? "bg-[var(--field)] text-white" : "bg-[var(--surface)]"
      }`}
    >
      <div className="flex items-start justify-between">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${index % 2 === 0 ? "bg-white/15" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}
        >
          {project.status || "Status not set"}
        </span>
        <BriefcaseBusiness size={22} aria-hidden="true" />
      </div>
      <h2 className="heading mt-5 text-2xl font-bold">{project.name}</h2>
      <p
        className={`mt-3 leading-7 ${index % 2 === 0 ? "text-white/70" : "text-[var(--muted)]"}`}
      >
        {project.description || "Description not set"}
      </p>
      <div
        className={`mt-6 grid grid-cols-2 gap-3 text-sm ${index % 2 === 0 ? "text-white/75" : "text-[var(--muted)]"}`}
      >
        <p>Start: {project.start || "Not set"}</p>
        <p>End: {project.end || "Not set"}</p>
      </div>
      {project.lead ? (
        <p
          className={`mt-3 text-sm font-semibold ${index % 2 === 0 ? "text-white/75" : "text-[var(--muted)]"}`}
        >
          Project lead: {project.lead}
        </p>
      ) : null}
      <div className="mt-6">
        <div className="flex items-center justify-between text-xs">
          <span>Project timeline</span>
          <span>{deliverables.length} deliverables</span>
        </div>
        <div
          className={`relative mt-3 h-3 rounded-full ${index % 2 === 0 ? "bg-white/20" : "bg-[var(--sunk)]"}`}
        >
          {range ? (
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[var(--pop)]"
              style={{ width: `${elapsed}%` }}
            />
          ) : null}
          {deliverables.map((deliverable) => {
            if (!deliverable.due || !start || !end) return null;
            const due = new Date(`${deliverable.due}T12:00:00`);
            const position = range
              ? Math.max(
                  2,
                  Math.min(
                    98,
                    ((due.getTime() - start.getTime()) / range) * 100,
                  ),
                )
              : 50;
            return (
              <span
                key={deliverable.id}
                title={`${deliverable.title} · ${deliverable.due}`}
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--rail)]"
                style={{ left: `${position}%` }}
              />
            );
          })}
          {range ? (
            <span
              title="Today"
              className="absolute top-1/2 h-5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--pop)]"
              style={{ left: `${elapsed}%` }}
            />
          ) : null}
        </div>
        <div className="mt-2 flex justify-between text-[10px] opacity-70">
          <span>{project.start || "Start"}</span>
          <span>{project.end || "End"}</span>
        </div>
      </div>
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
    <section className="mt-8 overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
      {items.length ? (
        items.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onOpen(item.key)}
            className="flex w-full cursor-pointer flex-col gap-3 border-b border-[var(--line)] p-5 text-left last:border-0 hover:bg-[var(--sunk)] sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="min-w-0">
              <span className="heading block text-xl font-bold">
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
  return (
    <section className="mt-8 grid gap-5">
      {data.meetings.map((note) => (
        <article
          key={note.id}
          className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6"
        >
          <div className="flex items-center gap-3 text-sm font-semibold text-[var(--accent)]">
            <FileText size={16} /> {note.kind}
          </div>
          <h2 className="heading mt-4 text-2xl font-bold">{note.title}</h2>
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

function People({ data }: { data: HubExport }) {
  return (
    <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.config.team.members.map((person, index) => (
        <article
          key={person}
          className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5"
        >
          <div
            className="grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold text-white"
            style={{
              background: ["#3730d9", "#8a2f6b", "#1f7a3c", "#a34a12"][
                index % 4
              ],
            }}
          >
            {person
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)}
          </div>
          <h2 className="heading mt-4 text-lg font-bold">{person}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">WDCR team member</p>
        </article>
      ))}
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
