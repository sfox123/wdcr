"use client";

import {
  BriefcaseBusiness,
  CalendarDays,
  FilePen,
  Handshake,
  House,
  type LucideIcon,
  NotebookPen,
  Plus,
  Search,
  SquareKanban,
  StickyNote,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar, AvatarProvider } from "@/components/avatar";
import { Board } from "@/components/board";
import {
  Brainstorms,
  type NewSession,
  SessionDialog,
  SessionPage,
} from "@/components/brainstorm";
import { Calendar } from "@/components/calendar";
import { useHubActions } from "@/components/hub-actions";
import { Journal } from "@/components/journal";
import { Logo } from "@/components/logo";
import {
  MeetingDock,
  type MeetingDraft,
  StartMeeting,
  useMeeting,
} from "@/components/meeting";
import { TeamProvider } from "@/components/names";
import { NoteDialog, Notes } from "@/components/notes";
import { Overview } from "@/components/overview";
import { Partners } from "@/components/partners";
import { People } from "@/components/people";
import { ProfileDialog } from "@/components/profile-dialog";
import { ProjectPage } from "@/components/project-page";
import { Projects } from "@/components/projects";
import { QuickAdd, type QuickTab, toQuickTab } from "@/components/quick-add";
import { WorkPanel } from "@/components/work-panel";
import { setAddress, useAddress } from "@/lib/address";
import type { HubExport } from "@/lib/data";
import { displayName, shortName } from "@/lib/people";
import { noFilter } from "@/lib/project-list";
import { toView } from "@/lib/views";
import { type Stage, workItems } from "@/lib/work";

export type View =
  | "overview"
  | "board"
  | "calendar"
  | "projects"
  | "journal"
  | "notes"
  | "people"
  | "whiteboard"
  | "partners";

const nav: Array<{ id: View; label: string; icon: LucideIcon }> = [
  { id: "overview", label: "Overview", icon: House },
  { id: "people", label: "People", icon: Users },
  { id: "projects", label: "Projects", icon: BriefcaseBusiness },
  { id: "board", label: "Board", icon: SquareKanban },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "journal", label: "Journal", icon: FilePen },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "whiteboard", label: "Whiteboard", icon: StickyNote },
  { id: "partners", label: "Partners", icon: Handshake },
];

export function Dashboard({
  data,
  today,
  userName,
  userEmail,
  isAdmin = false,
  aiReady = false,
}: {
  data: HubExport;
  today: string;
  userName: string;
  userEmail: string;
  isAdmin?: boolean;
  aiReady?: boolean;
}) {
  const { home, sample } = useHubActions();
  // The address holds what is open, so links can be shared and Back works.
  const params = useAddress();
  const view = toView(params.get("view") ?? undefined);
  const itemKey = params.get("item");
  const id = params.get("id");
  const addParam = params.get("add");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [query, setQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [wantedStage, setWantedStage] = useState<Stage>();
  const [adding, setAdding] = useState<{
    tab: QuickTab;
    title?: string;
  } | null>(
    addParam
      ? {
          tab: toQuickTab(addParam),
          title: params.get("title")?.slice(0, 180),
        }
      : null,
  );
  const [projectFilter, setProjectFilter] = useState(noFilter);
  const [session, setSession] = useState<NewSession | null>(null);
  const [meetingFor, setMeetingFor] = useState<{ project?: string } | null>(
    null,
  );
  const [newNote, setNewNote] = useState<{ draft?: MeetingDraft } | null>(null);
  const meeting = useMeeting((draft) => setNewNote({ draft }));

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

  const go = (
    next: View,
    open: { item?: string; id?: string | null } = {},
    replace = false,
  ) => {
    const address = new URLSearchParams({
      view: next,
      ...(open.id ? { id: open.id } : {}),
      ...(open.item ? { item: open.item } : {}),
    });
    setAddress(`${home}?${address}`, replace);
    if (next !== view || open.id !== id) window.scrollTo(0, 0);
  };
  const show = (next: View, item?: string, stage?: Stage) => {
    setWantedStage(stage);
    go(next, { item });
  };

  const name = displayName(userName);
  const actor = { name: userName, email: userEmail, isAdmin };
  const items = workItems(data);
  const avatars = new Map(
    (data.avatars ?? []).map((item) => [item.person, item.seed]),
  );
  const searchable = [
    "board",
    "calendar",
    "people",
    "journal",
    "partners",
  ].includes(view);
  const openItem = items.find((item) => item.key === itemKey);
  const project =
    view === "projects"
      ? data.projects.find((item) => item.id === id)
      : undefined;
  const openSession =
    view === "whiteboard"
      ? data.sessions?.find((item) => item.id === id)
      : undefined;
  const openNote =
    view === "notes" ? data.meetings.find((item) => item.id === id) : undefined;

  return (
    <TeamProvider value={data.config.team.members}>
      <AvatarProvider value={avatars}>
        <div className="lg:grid lg:grid-cols-[6.5rem_minmax(0,1fr)]">
          <div className="fixed inset-x-0 bottom-0 z-20 p-3 lg:sticky lg:inset-auto lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:items-center lg:overflow-y-auto lg:px-2 lg:py-6 lg:[scrollbar-width:none] lg:[@media(max-height:48rem)]:py-3">
            <div className="mb-5 hidden lg:block lg:[@media(max-height:48rem)]:mb-3">
              <Logo size={48} />
            </div>
            <nav
              aria-label="Main navigation"
              className="mx-auto flex max-w-xl justify-between rounded-3xl bg-[var(--surface)] p-1.5 shadow-lg lg:mx-0 lg:flex-col lg:gap-1 lg:shadow-[var(--shadow-card)] lg:[@media(max-height:48rem)]:gap-0"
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
                  className={`flex min-h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10px] font-medium transition-colors duration-200 lg:w-19 lg:flex-none lg:py-2.5 lg:text-[11px] lg:[@media(max-height:48rem)]:min-h-0 lg:[@media(max-height:48rem)]:py-1 ${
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
                className="relative ml-auto min-w-0 flex-1 sm:max-w-sm"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (view === "projects" || searchable) return;
                  show("board");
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
              <button
                type="button"
                onClick={() => setAdding({ tab: "task" })}
                aria-label="Quick add"
                className="flex h-11 cursor-pointer shrink-0 items-center gap-2 rounded-full bg-[var(--pop)] px-3 text-sm font-semibold text-[var(--on-pop)] sm:px-5"
              >
                <Plus size={19} aria-hidden="true" />
                <span className="hidden sm:inline">Quick add</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label={`Your profile, ${name}`}
                className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--surface)] p-1.5 text-sm font-medium md:pr-4"
              >
                <Avatar name={name} size={32} />
                <span className="hidden md:inline">
                  {shortName(name, data.config.team.members)}
                </span>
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
            {project || view === "overview" ? null : (
              <h1 className="heading mt-7 text-2xl font-semibold sm:text-3xl">
                {nav.find((item) => item.id === view)?.label}
              </h1>
            )}

            {view === "overview" ? (
              <Overview
                data={data}
                today={today}
                userName={userName}
                isAdmin={isAdmin}
                onOpen={show}
                onOpenCountry={(country) => {
                  setProjectFilter({ ...noFilter, country });
                  go("projects");
                }}
              />
            ) : null}
            {view === "board" ? (
              <Board
                items={items.filter((item) => item.kind === "task")}
                actor={actor}
                today={today}
                query={query}
                onAdd={() => setAdding({ tab: "task" })}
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
              <Brainstorms
                data={data}
                actor={actor}
                onOpen={(next) => go("whiteboard", { id: next })}
                onNew={setSession}
                onMakeTask={(title) => setAdding({ tab: "task", title })}
              />
            ) : null}
            {view === "projects" ? (
              project ? (
                <ProjectPage
                  key={project.id}
                  project={project}
                  data={data}
                  items={items}
                  today={today}
                  actor={actor}
                  aiReady={aiReady}
                  onBack={() => go("projects")}
                  onOpenWork={(item) =>
                    go("projects", { id: project.id, item })
                  }
                  onOpenNote={(next) => go("notes", { id: next })}
                  onOpenSession={(next) => go("whiteboard", { id: next })}
                  onOpenPaper={(next) => go("journal", { id: next })}
                  onStartMeeting={() => setMeetingFor({ project: project.id })}
                  onNewSession={() => setSession({ project: project.id })}
                />
              ) : (
                <Projects
                  data={data}
                  items={items}
                  filter={projectFilter}
                  onFilter={setProjectFilter}
                  onOpen={(next) => go("projects", { id: next })}
                />
              )
            ) : null}
            {view === "journal" ? (
              <Journal
                data={data}
                today={today}
                query={query}
                actor={actor}
                openId={id}
                onOpen={(next) => go("journal", { id: next }, !next)}
              />
            ) : null}
            {view === "partners" ? (
              <Partners
                data={data}
                query={query}
                actor={actor}
                onOpenProject={(next) => go("projects", { id: next })}
              />
            ) : null}
            {view === "notes" ? (
              <Notes
                data={data}
                meetingOn={meeting.live !== null}
                noteOpen={newNote !== null}
                onOpen={(next) => go("notes", { id: next })}
                onNew={(draft) => setNewNote({ draft })}
                onStartMeeting={() => setMeetingFor({})}
              />
            ) : null}
            {view === "people" ? (
              <People
                data={data}
                items={items}
                today={today}
                query={query}
                actor={actor}
                aiReady={aiReady}
                onOpenWork={(key) => show("people", key)}
                onOpenProject={(next) => go("projects", { id: next })}
              />
            ) : null}
            <footer className="mt-12 text-sm text-[var(--muted)]">
              Water Data for Climate Resilience Research Group (WDCR) ·
              Developed by Giriraj Amarnath
            </footer>
          </main>
        </div>

        {openItem ? (
          <WorkPanel
            key={openItem.key}
            item={openItem}
            data={data}
            actor={actor}
            wantedStage={wantedStage}
            onOpenProject={(next) => go("projects", { id: next })}
            onClose={() => {
              setWantedStage(undefined);
              go(view, { id }, true);
            }}
          />
        ) : null}
        {openSession ? (
          <SessionPage
            key={openSession.id}
            session={openSession}
            data={data}
            actor={actor}
            theme={theme}
            onClose={() => go("whiteboard")}
          />
        ) : null}
        {session ? (
          <SessionDialog
            start={session}
            projects={data.projects}
            onSaved={(next) => {
              setSession(null);
              go("whiteboard", { id: next });
            }}
            onClose={() => setSession(null)}
          />
        ) : null}
        {openNote ? (
          <NoteDialog
            key={openNote.id}
            note={openNote}
            projects={data.projects}
            today={today}
            aiReady={aiReady}
            onClose={() => go("notes", {}, true)}
          />
        ) : null}
        {newNote ? (
          <NoteDialog
            draft={newNote.draft}
            projects={data.projects}
            today={today}
            aiReady={aiReady}
            onClose={() => setNewNote(null)}
          />
        ) : null}
        {adding ? (
          <QuickAdd
            data={data}
            today={today}
            aiReady={aiReady}
            initialTab={adding.tab}
            title={adding.title}
            meetingOn={meeting.live !== null}
            onStartMeeting={() => {
              setAdding(null);
              setMeetingFor({});
            }}
            onDone={(tab, next) => {
              setAdding(null);
              if (tab === "task") show("board");
              else if (tab === "note") go("notes");
              else go("projects", { id: next });
            }}
            onClose={() => setAdding(null)}
          />
        ) : null}
        {meetingFor ? (
          <StartMeeting
            meeting={meeting}
            projects={data.projects}
            project={meetingFor.project}
            today={today}
            onClose={() => setMeetingFor(null)}
          />
        ) : null}
        <MeetingDock meeting={meeting} />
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
    </TeamProvider>
  );
}
