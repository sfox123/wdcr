"use client";

import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CloudLightning,
  CloudSun,
  Dices,
  FileText,
  Flag,
  Lightbulb,
  Sailboat,
  Sun,
  Waves,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Avatar } from "@/components/avatar";
import type { View } from "@/components/dashboard";
import { Landing } from "@/components/landing";
import { Name, useShortName } from "@/components/names";
import type { HubExport } from "@/lib/data";
import { relativeDay } from "@/lib/dates";
import {
  type AttentionKind,
  type DeliverableState,
  nextMoves,
  shownProgress,
  summariseOverview,
  type Target,
  type Weather,
} from "@/lib/overview";
import { displayName } from "@/lib/people";

const forecasts: Record<
  Weather,
  { title: string; line: string; icon: typeof Sun }
> = {
  storm: {
    title: "Storm watch",
    line: "Something is overdue or blocked. All hands on deck!",
    icon: CloudLightning,
  },
  clouds: {
    title: "A few clouds",
    line: "Nothing is overdue or blocked, but a few things need a look.",
    icon: CloudSun,
  },
  clear: {
    title: "Clear skies",
    line: "Nothing needs attention. Smooth sailing!",
    icon: Sun,
  },
  quiet: {
    title: "Quiet waters",
    line: "No work here yet. Add the first item to set sail.",
    icon: Waves,
  },
};

const attentionLabels: Record<AttentionKind, { label: string; tone: string }> =
  {
    approval: { label: "Awaiting approval", tone: "accent" },
    blocked: { label: "Blocked", tone: "critical" },
    overdue: { label: "Overdue", tone: "critical" },
    risk: { label: "At risk", tone: "soon" },
    report: { label: "Report", tone: "soon" },
    dates: { label: "Check dates", tone: "soon" },
    quiet: { label: "Gone quiet", tone: "accent" },
  };

const states: Array<{ id: DeliverableState; label: string; color: string }> = [
  { id: "done", label: "Done", color: "#0aac23" },
  { id: "review", label: "Awaiting approval", color: "#6a4ce2" },
  { id: "going", label: "In progress", color: "#257de0" },
  { id: "risk", label: "At risk", color: "#fbb315" },
  { id: "late", label: "Overdue", color: "#dc3c3d" },
  { id: "idle", label: "Not started", color: "#9fb0b8" },
];

const ATTENTION_LIMIT = 5;
const PROJECT_LIMIT = 4;
const UPCOMING_LIMIT = 6;

export function Overview({
  data,
  today,
  userName,
  isAdmin,
  onOpen,
  onOpenCountry,
}: {
  data: HubExport;
  today: string;
  userName: string;
  isAdmin: boolean;
  onOpen: (view: View, key?: string) => void;
  /** Shows the projects in one country. */
  onOpenCountry: (country: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const summary = summariseOverview(data, today);
  const forecast = forecasts[summary.weather];
  const ForecastIcon = forecast.icon;
  const attention = showAll
    ? summary.attention
    : summary.attention.slice(0, ATTENTION_LIMIT);

  const open = (item: { id: string; target: Target }) =>
    item.target === "board" ? onOpen("board", item.id) : onOpen(item.target);

  const tiles = [
    {
      label: "Active projects",
      value: summary.activeProjects,
      detail: `${data.projects.length} in total`,
      icon: BriefcaseBusiness,
      tint: "var(--tint-mint)",
      open: () => onOpen("projects"),
    },
    {
      label: "Deliverables done",
      value: summary.done,
      detail: `of ${data.deliverables.length}`,
      icon: ClipboardCheck,
      tint: "var(--tint-peach)",
      open: () => onOpen("projects"),
    },
    {
      label: "Need attention",
      value: summary.attention.length,
      detail: "See the list",
      icon: Lightbulb,
      tint: "var(--tint-coral)",
      open: () => {
        setShowAll(true);
        document.getElementById("attention")?.focus();
      },
    },
    {
      label: "Open tasks",
      value: summary.openActions,
      detail: `${data.tasks.length} in total`,
      icon: CheckCircle2,
      tint: "var(--tint-pink)",
      open: () => onOpen("board"),
    },
    {
      label: "Reports due",
      value: summary.reportsDue,
      detail: "Within 14 days",
      icon: FileText,
      tint: "var(--tint-lilac)",
      open: () => onOpen("projects"),
    },
  ];

  return (
    <div className="mt-6 space-y-8">
      <Landing
        data={data}
        firstName={displayName(userName).split(" ")[0]}
        isAdmin={isAdmin}
        onOpen={onOpen}
        onOpenCountry={onOpenCountry}
      />
      <section className="relative overflow-hidden rounded-3xl bg-[var(--field)] p-6 pb-14 text-white sm:p-8 sm:pb-16">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="bob grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-[var(--pop)] text-[var(--on-pop)]">
              <ForecastIcon size={34} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white/75">
                Today’s team forecast
              </p>
              <h2 className="heading mt-1 text-3xl font-semibold">
                {forecast.title}
              </h2>
              <p className="mt-2 max-w-md leading-7 text-white/85">
                {forecast.line}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-white/30 bg-[#063b3a]">
              {summary.averageProgress ? (
                <div
                  className="water text-[#0b8f8a]"
                  style={{ height: `${summary.averageProgress}%` }}
                />
              ) : null}
              <p className="heading relative text-2xl font-semibold">
                {summary.averageProgress === null
                  ? "–"
                  : `${summary.averageProgress}%`}
              </p>
            </div>
            <p className="max-w-32 text-sm text-white/85">
              {summary.averageProgress === null
                ? "Water level: Not set until there is a deliverable"
                : "Water level: average deliverable progress"}
            </p>
          </div>
        </div>
        <div aria-hidden="true" className="water h-7 text-white/10" />
        <div
          aria-hidden="true"
          className="water water-slow h-4 text-white/15"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
        <Card>
          <h2
            id="attention"
            tabIndex={-1}
            className="heading scroll-mt-6 text-xl font-semibold"
          >
            Needs attention
          </h2>
          {attention.length ? (
            <ul className="mt-4 space-y-3">
              {attention.map((item) => {
                const { label, tone } = attentionLabels[item.kind];
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => open(item)}
                      className="lift flex w-full cursor-pointer flex-col items-start gap-2 rounded-2xl bg-[var(--sunk)] p-4 text-left sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-sm text-[var(--muted)]">
                          {item.detail}
                        </span>
                      </span>
                      <span
                        className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                        style={{
                          background: `var(--${tone}-soft)`,
                          color: `var(--${tone})`,
                        }}
                      >
                        {label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>All calm. Nothing needs a nudge today.</Empty>
          )}
          {summary.attention.length > ATTENTION_LIMIT ? (
            <button
              type="button"
              aria-expanded={showAll}
              onClick={() => setShowAll(!showAll)}
              className="mt-4 cursor-pointer text-sm font-semibold text-[var(--accent)]"
            >
              {showAll ? "Show fewer" : `Show all ${summary.attention.length}`}
            </button>
          ) : null}
        </Card>
        <NextMove
          data={data}
          today={today}
          userName={userName}
          onOpen={onOpen}
        />
      </div>

      <section
        aria-label="Key figures"
        className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5"
      >
        {tiles.map(({ icon: Icon, ...tile }) => (
          <button
            key={tile.label}
            type="button"
            onClick={tile.open}
            className="lift cursor-pointer rounded-3xl bg-[var(--surface)] p-5 text-left"
          >
            <span
              className="grid h-10 w-10 place-items-center rounded-full"
              style={{ background: tile.tint }}
            >
              <Icon size={19} aria-hidden="true" />
            </span>
            <span className="heading mt-3 block text-4xl font-semibold">
              {tile.value}
            </span>
            <span className="mt-1 block text-sm font-semibold">
              {tile.label}
            </span>
            <span className="mt-1 block text-xs text-[var(--muted)]">
              {tile.detail}
            </span>
          </button>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
        <Regatta data={data} onOpen={onOpen} />
        <Card>
          <h2 className="heading text-xl font-semibold">
            Coming up in 30 days
          </h2>
          {summary.upcoming.length ? (
            <ul className="mt-4 space-y-3">
              {summary.upcoming.slice(0, UPCOMING_LIMIT).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => open(item)}
                    className="lift flex w-full cursor-pointer items-center gap-4 rounded-2xl bg-[var(--sunk)] p-4 text-left"
                  >
                    <CalendarDays
                      size={19}
                      className="shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-sm font-semibold">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-xs text-[var(--muted)]">
                        {item.label} {relativeDay(today, item.day)} · {item.day}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing dated in the next 30 days.</Empty>
          )}
          {summary.upcoming.length > UPCOMING_LIMIT ? (
            <button
              type="button"
              onClick={() => onOpen("calendar")}
              className="mt-4 cursor-pointer text-sm font-semibold text-[var(--accent)]"
            >
              See all {summary.upcoming.length} on the calendar
            </button>
          ) : null}
        </Card>
      </div>

      <div className="gap-6 space-y-6 lg:columns-2">
        <Card>
          <h2 className="heading text-xl font-semibold">
            Deliverables by status
          </h2>
          {data.deliverables.length ? (
            <>
              <div aria-hidden="true" className="mt-5 flex h-5 gap-0.5">
                {states.map((state) => {
                  const count = summary.states.get(state.id);
                  return count ? (
                    <div
                      key={state.id}
                      title={`${state.label}: ${count}`}
                      className="rounded"
                      style={{ background: state.color, flexGrow: count }}
                    />
                  ) : null;
                })}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
                {states.map((state) => (
                  <li key={state.id} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ background: state.color }}
                    />
                    {state.label}
                    <strong>{summary.states.get(state.id) ?? 0}</strong>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <Empty>No deliverables yet.</Empty>
          )}
        </Card>
        <Card>
          <h2 className="heading text-xl font-semibold">
            Deliverables by type
          </h2>
          {summary.types.length ? (
            <Bars
              rows={summary.types.map((row) => ({
                label: row.label,
                value: row.total,
                text: String(row.total),
              }))}
            />
          ) : (
            <Empty>No deliverables yet.</Empty>
          )}
        </Card>
        <Card>
          <h2 className="heading text-xl font-semibold">
            Who is carrying what
          </h2>
          <Bars
            rows={summary.workload.map((row) => ({
              label: row.name,
              person: row.known ? row.name : "",
              value: row.deliverables + row.actions,
              text: `${plural(row.deliverables, "deliverable")}, ${plural(row.actions, "task")}`,
            }))}
          />
        </Card>
        <NotesChart
          weeks={summary.notesByWeek}
          onOpen={() => onOpen("notes")}
        />
      </div>
    </div>
  );
}

function NextMove({
  data,
  today,
  userName,
  onOpen,
}: {
  data: HubExport;
  today: string;
  userName: string;
  onOpen: (view: "board", key: string) => void;
}) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const { mine, items } = nextMoves(data, userName);
  const picked = items.find((item) => item.id === pickedId);

  const pick = () => {
    const others = items.filter((item) => item.id !== pickedId);
    const pool = others.length ? others : items;
    setPickedId(pool[Math.floor(Math.random() * pool.length)].id);
  };

  return (
    <section className="flex flex-col self-start rounded-3xl bg-[var(--pop)] p-6 text-[var(--on-pop)]">
      <h2 className="heading text-xl font-semibold">Can’t decide?</h2>
      <p className="mt-2 text-sm leading-6">
        {items.length === 0
          ? "There is no open work to pick from."
          : mine
            ? "Let the dice choose one of your open items."
            : "Nothing open is under your name, so the dice pick from the team’s work."}
      </p>
      <div aria-live="polite" className="my-5 flex-1">
        {picked ? (
          <div key={picked.id} className="pop rounded-2xl bg-white p-4">
            <p className="font-semibold">{picked.title}</p>
            <p className="mt-1 text-sm">
              {picked.owner ? <Name of={picked.owner} /> : "No owner yet"} · Due{" "}
              {picked.due ? relativeDay(today, picked.due) : "Not set"}
            </p>
            <button
              type="button"
              onClick={() => onOpen("board", picked.id)}
              className="mt-3 flex cursor-pointer items-center gap-2 text-sm font-semibold underline underline-offset-4"
            >
              Open it
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
      {items.length ? (
        <button
          type="button"
          onClick={pick}
          className="lift flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#12302f] px-4 py-3 font-semibold text-white"
        >
          <Dices size={20} aria-hidden="true" />
          {picked ? "Roll again" : "Roll the dice"}
        </button>
      ) : null}
    </section>
  );
}

function Regatta({
  data,
  onOpen,
}: {
  data: HubExport;
  onOpen: (view: Target) => void;
}) {
  const fleets = data.projects
    .map((project) => {
      const all = data.deliverables.filter(
        (item) => item.project === project.id,
      );
      const boats = all.filter((item) => item.status !== "Done");
      return { project, boats, home: all.length - boats.length };
    })
    .filter((fleet) => fleet.boats.length);

  return (
    <Card>
      <h2 className="heading text-xl font-semibold">Project regatta</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Each boat is a deliverable, sailing towards done. Finished ones are
        home.
      </p>
      {fleets.length ? (
        <div className="mt-5 space-y-6">
          {fleets.slice(0, PROJECT_LIMIT).map(({ project, boats, home }) => (
            <div key={project.id}>
              <h3 className="flex justify-between gap-3 font-semibold">
                {project.name}
                {home ? (
                  <span className="text-sm font-medium text-[var(--muted)]">
                    {home} home
                  </span>
                ) : null}
              </h3>
              <ul className="mt-2 space-y-3">
                {boats.map((boat) => {
                  const progress = shownProgress(boat);
                  return (
                    <li key={boat.id}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span>{boat.title}</span>
                        <span className="font-semibold">{progress}%</span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="relative mt-1 h-10 overflow-hidden rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"
                      >
                        <div className="water h-3 opacity-40" />
                        <Flag
                          size={18}
                          className="absolute right-2 top-2 text-[var(--ok)]"
                        />
                        <div className="absolute inset-y-0 left-2 right-14">
                          <span
                            className="absolute bottom-1.5"
                            style={{ left: `${progress}%` }}
                          >
                            <Sailboat size={24} className="bob" />
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <Empty>
          {data.deliverables.length
            ? "Every boat is home."
            : "No boats on the water yet. Add a deliverable to launch one."}
        </Empty>
      )}
      <button
        type="button"
        onClick={() => onOpen("projects")}
        className="mt-5 cursor-pointer text-sm font-semibold text-[var(--accent)]"
      >
        See all {plural(data.projects.length, "project")}
      </button>
    </Card>
  );
}

function NotesChart({
  weeks,
  onOpen,
}: {
  weeks: number[];
  onOpen: () => void;
}) {
  const total = weeks.reduce((sum, value) => sum + value, 0);
  const peak = Math.max(...weeks, 1);
  return (
    <Card>
      <h2 className="heading text-xl font-semibold">
        Notes in the last 13 weeks
      </h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {plural(total, "note")} logged, {weeks.at(-1)} in the last 7 days
      </p>
      <div
        aria-hidden="true"
        className="mt-5 flex h-28 items-end gap-1 border-b border-[var(--line)]"
      >
        {weeks.map((count, index) => {
          const ago = weeks.length - 1 - index;
          return (
            <div
              key={ago}
              title={`${ago === 0 ? "Last 7 days" : `${plural(ago, "week")} earlier`}: ${plural(count, "note")}`}
              className="flex h-full flex-1 items-end justify-center"
            >
              <div
                className="w-full max-w-6 rounded-t bg-[var(--accent)]"
                style={{ height: `${(count / peak) * 100}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-[var(--muted)]">
        <span>13 weeks ago</span>
        <span>Today</span>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="mt-4 cursor-pointer text-sm font-semibold text-[var(--accent)]"
      >
        Open notes
      </button>
    </Card>
  );
}

function Bars({
  rows,
}: {
  rows: Array<{
    label: string;
    value: number;
    text: string;
    /** Set for people, empty when the owner is unknown. */
    person?: string;
  }>;
}) {
  const short = useShortName();
  const peak = Math.max(...rows.map((row) => row.value), 1);
  return (
    <ul className="mt-5 space-y-4">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex flex-wrap justify-between gap-x-3 text-sm">
            <span className="flex items-center gap-2 font-medium">
              {row.person === undefined ? null : (
                <Avatar name={row.person} size={26} />
              )}
              {row.person ? short(row.label) : row.label}
            </span>
            <span className="text-[var(--muted)]">{row.text}</span>
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-2 rounded-full bg-[var(--accent-soft)]"
          >
            <div
              className="h-full rounded-full bg-[var(--accent)]"
              style={{ width: `${(row.value / peak) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <section className="min-w-0 break-inside-avoid self-start rounded-3xl bg-[var(--surface)] p-6">
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="mt-4 rounded-2xl bg-[var(--sunk)] p-6 text-center text-sm text-[var(--muted)]">
      {children}
    </p>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
