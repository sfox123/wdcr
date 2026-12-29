"use client";

import {
  BellRing,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Moon,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  claimTaskAction,
  finishTaskAction,
  submitTaskAction,
  updateTaskProgressAction,
} from "@/app/task-actions";
import type { HubExport } from "@/lib/data";

export type View =
  | "overview"
  | "projects"
  | "deliverables"
  | "board"
  | "actions"
  | "notes"
  | "people";

const nav: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "deliverables", label: "Deliverables", icon: ClipboardCheck },
  { id: "board", label: "Board", icon: CheckCircle2 },
  { id: "actions", label: "Actions", icon: CheckCircle2 },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "people", label: "People", icon: Users },
];

export function Dashboard({
  data,
  userName,
  userEmail,
  initialView = "overview",
  isAdmin = false,
}: {
  data: HubExport;
  userName: string;
  userEmail: string;
  initialView?: View;
  isAdmin?: boolean;
}) {
  const [view, setView] = useState<View>(initialView);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("wdcr-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    const next = (saved === "dark" || saved === "light" ? saved : preferred) as
      | "light"
      | "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("wdcr-theme", next);
  };

  const filteredDeliverables = useMemo(
    () =>
      data.deliverables.filter((item) =>
        `${item.title} ${item.owner} ${item.project}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [data.deliverables, query],
  );

  const projectById = new Map(
    data.projects.map((project) => [project.id, project]),
  );
  const totalProgress = Math.round(
    data.deliverables.reduce((sum, item) => sum + item.progress, 0) /
      Math.max(data.deliverables.length, 1),
  );

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="bg-[var(--rail)] px-4 py-5 text-white lg:min-h-screen lg:px-5 lg:py-8">
        <div className="flex items-center justify-between lg:block">
          <div>
            <div className="flex items-center gap-3">
              <a
                href="/quick"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[var(--accent)] text-white shadow-md transition hover:-translate-y-0.5"
                aria-label="Quick add project, task or note"
                title="Quick add"
              >
                <Plus size={20} aria-hidden="true" />
              </a>
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f7bd3b] text-[var(--rail)] shadow-lg">
                <Sparkles size={22} aria-hidden="true" />
              </div>
              <div>
                <p className="heading text-xl font-bold">WDCR Hub</p>
                <p className="text-xs text-white/60">
                  Climate resilience, together
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
        <nav
          aria-label="Main navigation"
          className="mt-6 flex gap-2 overflow-x-auto pb-2 lg:mt-10 lg:flex-col lg:overflow-visible"
        >
          {nav.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <a
                key={item.id}
                href={`/?view=${item.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  setView(item.id);
                  window.history.replaceState(null, "", `/?view=${item.id}`);
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--rail-active)] text-white shadow-lg"
                    : "text-white/65 hover:bg-white/10 hover:text-white"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </a>
            );
          })}
        </nav>
        {isAdmin ? (
          <a
            href="/admin"
            className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/65 transition hover:bg-white/10 hover:text-white"
          >
            <Sparkles size={18} aria-hidden="true" />
            Admin
          </a>
        ) : null}
        <div className="mt-6 hidden rounded-2xl border border-white/10 bg-white/5 p-4 lg:block">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">
            Signed in as
          </p>
          <p className="mt-2 truncate text-sm font-semibold">{userName}</p>
          <p className="mt-1 truncate text-xs text-white/55">{userEmail}</p>
          <a
            href="/signout"
            className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </a>
        </div>
        <a
          href="/signout"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm font-semibold text-white/70 lg:hidden"
        >
          <LogOut size={16} aria-hidden="true" />
          Sign out
        </a>
      </aside>

      <section className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--accent)]">
              {view === "overview" ? "Good to see you" : "WDCR workspace"}
            </p>
            <h1 className="heading mt-1 text-3xl font-bold sm:text-4xl">
              {view === "overview"
                ? `Hi, ${userName.split(" ")[0]}!`
                : nav.find((item) => item.id === view)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <label className="relative flex-1 sm:w-72">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <span className="sr-only">Search the hub</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search deliverables…"
                className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-3 pl-11 pr-4 text-sm shadow-sm"
              />
            </label>
            <button
              type="button"
              className="relative grid h-11 w-11 place-items-center rounded-2xl border border-[var(--line)] bg-[var(--surface)]"
              aria-label="Email notification settings"
            >
              <BellRing size={19} aria-hidden="true" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#f7bd3b]" />
            </button>
          </div>
        </header>

        {view === "overview" ? (
          <Overview
            data={data}
            totalProgress={totalProgress}
            setView={setView}
          />
        ) : null}
        {view === "projects" ? <Projects data={data} /> : null}
        {view === "deliverables" ? (
          <Deliverables
            items={filteredDeliverables}
            projectById={projectById}
          />
        ) : null}
        {view === "board" || view === "actions" ? (
          <Actions data={data} />
        ) : null}
        {view === "notes" ? <Notes data={data} /> : null}
        {view === "people" ? <People data={data} /> : null}
      </section>
    </main>
  );
}

function Overview({
  data,
  totalProgress,
  setView,
}: {
  data: HubExport;
  totalProgress: number;
  setView: (view: View) => void;
}) {
  const kpis = [
    {
      label: "Active projects",
      value: data.projects.filter((project) => project.status === "Active")
        .length,
      detail: `${data.projects.length} total`,
      color: "#0a6c84",
    },
    {
      label: "Deliverables",
      value: data.deliverables.length,
      detail: `${totalProgress}% average progress`,
      color: "#6a4ce2",
    },
    {
      label: "Team members",
      value: data.config.team.members.length,
      detail: "WDCR roster",
      color: "#1f7a3c",
    },
    {
      label: "Notes logged",
      value: data.meetings.length,
      detail: "Original text kept",
      color: "#d27d05",
    },
  ];

  return (
    <div className="mt-8 space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article
            key={kpi.label}
            className="relative overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_12px_35px_rgba(12,42,57,.08)]"
          >
            <div
              className="absolute -right-6 -top-8 h-24 w-24 rounded-full opacity-15"
              style={{ background: kpi.color }}
            />
            <p className="text-sm font-semibold text-[var(--muted)]">
              {kpi.label}
            </p>
            <p className="heading mt-3 text-4xl font-bold">{kpi.value}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{kpi.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
        <article className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_12px_35px_rgba(12,42,57,.08)]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                Needs attention
              </p>
              <h2 className="heading mt-2 text-2xl font-bold">
                A little nudge
              </h2>
            </div>
            <Lightbulb className="text-[#f7bd3b]" aria-hidden="true" />
          </div>
          <div className="mt-5 space-y-3">
            {data.deliverables.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView("deliverables")}
                className="flex w-full items-center justify-between rounded-2xl bg-[var(--sunk)] p-4 text-left transition hover:-translate-y-0.5"
              >
                <span>
                  <span className="block font-semibold">{item.title}</span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">
                    {item.owner} · Due {item.due || "Not set"}
                  </span>
                </span>
                <span className="rounded-full bg-[var(--soon-soft)] px-3 py-1 text-xs font-semibold text-[var(--soon)]">
                  {item.progress}%
                </span>
              </button>
            ))}
          </div>
        </article>

        <article className="rounded-3xl bg-[var(--rail)] p-6 text-white shadow-[0_18px_50px_rgba(12,42,57,.24)]">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f7bd3b] text-[var(--rail)]">
              <BellRing size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-white/55">
                Email channel
              </p>
              <h2 className="heading mt-1 text-xl font-bold">Weekly digest</h2>
            </div>
          </div>
          <p className="mt-5 leading-7 text-white/70">
            Personal reminders are sent by email. The route is ready for your
            email provider credentials.
          </p>
          <div className="mt-5 rounded-2xl bg-white/10 p-4 text-sm">
            <p className="font-semibold">Current allowlist</p>
            <p className="mt-1 text-white/65">s.thangaraj@cgiar.org</p>
          </div>
        </article>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
          <h2 className="heading text-xl font-bold">Project pulse</h2>
          <div className="mt-5 space-y-5">
            {data.projects.map((project) => {
              const projectDeliverables = data.deliverables.filter(
                (item) => item.project === project.id,
              );
              const progress = projectDeliverables.length
                ? Math.round(
                    projectDeliverables.reduce(
                      (sum, item) => sum + item.progress,
                      0,
                    ) / projectDeliverables.length,
                  )
                : 0;
              return (
                <div key={project.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{project.name}</span>
                    <span className="text-[var(--muted)]">{progress}%</span>
                  </div>
                  <div className="mt-2 h-3 rounded-full bg-[var(--sunk)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0a6c84] to-[#58bdd0]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
        <article className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
          <h2 className="heading text-xl font-bold">Coming up</h2>
          <div className="mt-5 space-y-3">
            {data.deliverables.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-2xl bg-[var(--sunk)] p-4"
              >
                <CalendarDays size={19} className="text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {item.due || "Date not set"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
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
      className={`rounded-3xl p-6 shadow-[0_14px_40px_rgba(12,42,57,.12)] ${
        index % 2 === 0
          ? "bg-gradient-to-br from-[#0a6c84] to-[#17475c] text-white"
          : "bg-[var(--surface)]"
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
              className="absolute inset-y-0 left-0 rounded-full bg-[#f7bd3b]"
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
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#6a4ce2]"
                style={{ left: `${position}%` }}
              />
            );
          })}
          {range ? (
            <span
              title="Today"
              className="absolute top-1/2 h-5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f7bd3b]"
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
  projectById,
}: {
  items: HubExport["deliverables"];
  projectById: Map<string, HubExport["projects"][number]>;
}) {
  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
      {items.length ? (
        items.map((item) => (
          <article
            key={item.id}
            className="border-b border-[var(--line)] p-5 last:border-0 sm:p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {item.type}
                </p>
                <h2 className="heading mt-2 text-xl font-bold">{item.title}</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {projectById.get(item.project)?.name || "No project"} ·{" "}
                  {item.owner}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-[var(--muted)]">Due</p>
                  <p className="mt-1 text-sm font-semibold">
                    {item.due || "Not set"}
                  </p>
                </div>
                <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
                  {item.progress}%
                </div>
              </div>
            </div>
          </article>
        ))
      ) : (
        <EmptyState label="No deliverables match this search." />
      )}
    </section>
  );
}

function Actions({ data }: { data: HubExport }) {
  const [evidence, setEvidence] = useState<
    Record<string, { key: string; name: string }>
  >({});
  const uploadEvidence = async (taskId: string, file: File) => {
    const response = await fetch("/api/files/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type || "application/octet-stream",
      }),
    });
    if (!response.ok) throw new Error("upload_url_failed");
    const result = (await response.json()) as { url: string; key: string };
    await fetch(result.url, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    setEvidence((current) => ({
      ...current,
      [taskId]: { key: result.key, name: file.name },
    }));
  };
  const columns: Array<{
    key: string;
    label: string;
    color: string;
    statuses: string[];
  }> = [
    {
      key: "open",
      label: "Ready",
      color: "#0a6c84",
      statuses: ["open", "assigned"],
    },
    { key: "doing", label: "Doing", color: "#257de0", statuses: ["doing"] },
    {
      key: "blocked",
      label: "Blocked",
      color: "#dc3c3d",
      statuses: ["blocked"],
    },
    {
      key: "submitted",
      label: "For approval",
      color: "#6a4ce2",
      statuses: ["submitted"],
    },
    { key: "done", label: "Approved", color: "#1f7a3c", statuses: ["done"] },
  ];

  return (
    <section className="mt-8">
      {data.tasks.length ? (
        <div className="grid gap-4 xl:grid-cols-5">
          {columns.map((column) => {
            const tasks = data.tasks.filter((task) =>
              column.statuses.includes(task.status),
            );
            return (
              <article
                key={column.key}
                className="min-h-64 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-3"
              >
                <div className="flex items-center gap-2 px-2 py-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: column.color }}
                  />
                  <h2 className="text-sm font-bold">{column.label}</h2>
                  <span className="ml-auto rounded-full bg-[var(--sunk)] px-2 py-1 text-xs">
                    {tasks.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {tasks.map((task) => (
                    <details
                      key={task.id}
                      className="group rounded-2xl border border-[var(--line)] bg-[var(--background)] p-3"
                    >
                      <summary className="cursor-pointer list-none">
                        <p className="text-sm font-bold leading-5">
                          {task.title}
                        </p>
                        <p className="mt-2 text-xs text-[var(--muted)]">
                          {task.owner || "Unassigned"} · {task.due || "No date"}
                        </p>
                        <div className="mt-3 h-2 rounded-full bg-[var(--line)]">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${task.progress || 0}%`,
                              background: column.color,
                            }}
                          />
                        </div>
                      </summary>
                      <div className="mt-4 border-t border-[var(--line)] pt-4">
                        {task.status === "open" ? (
                          <form action={claimTaskAction} className="mb-3">
                            <input
                              type="hidden"
                              name="taskId"
                              value={task.id}
                            />
                            <button
                              type="submit"
                              className="w-full cursor-pointer rounded-xl border border-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent)]"
                            >
                              Claim task
                            </button>
                          </form>
                        ) : null}
                        {["assigned", "doing", "blocked"].includes(
                          task.status,
                        ) ? (
                          <form
                            action={updateTaskProgressAction}
                            className="space-y-3"
                          >
                            <input
                              type="hidden"
                              name="taskId"
                              value={task.id}
                            />
                            <input
                              type="hidden"
                              name="attachmentKey"
                              value={
                                evidence[task.id]?.key ||
                                task.attachmentKey ||
                                ""
                              }
                            />
                            <input
                              type="hidden"
                              name="attachmentName"
                              value={
                                evidence[task.id]?.name ||
                                task.attachmentName ||
                                ""
                              }
                            />
                            <label className="block text-xs font-bold">
                              Status
                              <select
                                name="status"
                                defaultValue={
                                  task.status === "assigned"
                                    ? "doing"
                                    : task.status
                                }
                                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                              >
                                <option value="doing">Doing</option>
                                <option value="blocked">
                                  Blocked — needs help
                                </option>
                              </select>
                            </label>
                            <label className="block text-xs font-bold">
                              Progress: {task.progress || 0}%
                              <input
                                name="progress"
                                type="range"
                                min="0"
                                max="100"
                                defaultValue={task.progress || 0}
                                className="mt-2 w-full accent-[var(--accent)]"
                              />
                            </label>
                            <label className="block text-xs font-bold">
                              Update / blocker / evidence
                              <textarea
                                name="note"
                                defaultValue={task.note || ""}
                                rows={3}
                                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                              />
                            </label>
                            <button
                              type="submit"
                              className="w-full cursor-pointer rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-bold text-white"
                            >
                              Save update
                            </button>
                            <label className="block cursor-pointer rounded-xl border border-[var(--line)] px-3 py-2 text-center text-xs font-bold">
                              Attach document or screenshot
                              <input
                                type="file"
                                accept=".pdf,.docx,.xlsx,.pptx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp,.mp3,.m4a,.wav,.webm"
                                className="sr-only"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) {
                                    void uploadEvidence(task.id, file).catch(
                                      () => alert("Evidence upload failed."),
                                    );
                                  }
                                }}
                              />
                            </label>
                            {evidence[task.id]?.name ? (
                              <p className="text-xs font-bold text-[var(--ok)]">
                                Attached: {evidence[task.id].name}
                              </p>
                            ) : null}
                          </form>
                        ) : null}
                        {["assigned", "doing", "blocked"].includes(
                          task.status,
                        ) ? (
                          <form
                            action={submitTaskAction}
                            className="mt-3 space-y-3"
                          >
                            <input
                              type="hidden"
                              name="taskId"
                              value={task.id}
                            />
                            <input type="hidden" name="progress" value="100" />
                            <input
                              type="hidden"
                              name="attachmentKey"
                              value={
                                evidence[task.id]?.key ||
                                task.attachmentKey ||
                                ""
                              }
                            />
                            <input
                              type="hidden"
                              name="attachmentName"
                              value={
                                evidence[task.id]?.name ||
                                task.attachmentName ||
                                ""
                              }
                            />
                            <label className="block text-xs font-bold">
                              Completion note
                              <textarea
                                name="note"
                                required
                                rows={2}
                                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                              />
                            </label>
                            <button
                              type="submit"
                              className="w-full cursor-pointer rounded-xl bg-[var(--soon)] px-3 py-2 text-sm font-bold text-white"
                            >
                              Submit for approval
                            </button>
                          </form>
                        ) : null}
                        {task.status === "submitted" ? (
                          <form action={finishTaskAction} className="space-y-3">
                            <input
                              type="hidden"
                              name="taskId"
                              value={task.id}
                            />
                            <label className="block text-xs font-bold">
                              Approval note
                              <textarea
                                name="note"
                                rows={2}
                                className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2"
                              />
                            </label>
                            <button
                              type="submit"
                              className="w-full cursor-pointer rounded-xl bg-[var(--ok)] px-3 py-2 text-sm font-bold text-white"
                            >
                              Approve & finish
                            </button>
                          </form>
                        ) : null}
                        {task.note ? (
                          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                            Latest: {task.note}
                          </p>
                        ) : null}
                        {task.attachmentName ? (
                          <p className="mt-2 text-xs font-bold text-[var(--accent)]">
                            Evidence: {task.attachmentName}
                          </p>
                        ) : null}
                      </div>
                    </details>
                  ))}
                  {tasks.length === 0 ? (
                    <div className="grid min-h-32 place-items-center rounded-2xl border border-dashed border-[var(--line)] text-xs text-[var(--muted)]">
                      Drop or add a task here
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState label="No tasks yet. Use Quick Add to create the first task." />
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
          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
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
              background: ["#0a6c84", "#6a4ce2", "#1f7a3c", "#d27d05"][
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
