"use client";

import {
  ArrowLeft,
  FileText,
  Mic,
  Paperclip,
  Pencil,
  Plus,
  StickyNote,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { AiSummary } from "@/components/ai-summary";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { fileHref } from "@/components/files";
import { Name, useShortName } from "@/components/names";
import { StatusChip } from "@/components/projects";
import {
  DeliverableForm,
  ProjectForm,
  TaskForm,
} from "@/components/record-forms";
import { placeOf } from "@/lib/countries";
import type { HubExport } from "@/lib/data";
import { daysBetween } from "@/lib/dates";
import { samePerson } from "@/lib/people";
import { daysOf, type Project, sumDays } from "@/lib/records";
import {
  type Actor,
  editsProject,
  leadsProject,
  stageLabel,
  stages,
  type WorkItem,
} from "@/lib/work";

type Adding = { kind: "deliverable" } | { kind: "task"; deliverable: string };

/** Everything about one project in one place. */
export function ProjectPage({
  project,
  data,
  items: allItems,
  today,
  actor,
  aiReady,
  onBack,
  onOpenWork,
  onOpenNote,
  onOpenSession,
  onOpenPaper,
  onStartMeeting,
  onNewSession,
}: {
  project: Project;
  data: HubExport;
  items: WorkItem[];
  today: string;
  actor: Actor;
  aiReady: boolean;
  onBack: () => void;
  onOpenWork: (key: string) => void;
  onOpenNote: (id: string) => void;
  onOpenSession: (id: string) => void;
  onOpenPaper: (id: string) => void;
  onStartMeeting: () => void;
  onNewSession: () => void;
}) {
  const short = useShortName();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState<Adding | null>(null);
  const team = data.config.team.members;
  const editable = editsProject(project, actor);
  const items = allItems.filter((item) => item.project?.id === project.id);
  const deliverables = items.filter((item) => item.kind === "deliverable");
  const tasks = items.filter((item) => item.kind === "task");
  const loose = tasks.filter((task) => !task.deliverable);
  const notes = data.meetings
    .filter((note) => note.project === project.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const sessions = (data.sessions ?? []).filter(
    (session) => session.project === project.id,
  );
  const events = (data.events ?? [])
    .filter((event) => event.project === project.id)
    .sort((a, b) => a.start.localeCompare(b.start));
  const time = (data.profiles ?? []).flatMap((profile) =>
    profile.time
      .filter((row) => row.project === project.id)
      .map((row) => ({
        name:
          team.find((member) => samePerson(member, profile.person)) ??
          profile.person,
        days: daysOf(row),
      })),
  );
  const papers = (data.articles ?? []).filter(
    (article) => article.project === project.id,
  );
  const files = [
    ...items.flatMap((item) =>
      item.files.map((file) => ({ file, from: item.title })),
    ),
    ...notes.flatMap((note) =>
      note.attachmentKey
        ? [
            {
              file: {
                name: note.attachmentName || "Attachment",
                key: note.attachmentKey,
              },
              from: note.title,
            },
          ]
        : [],
    ),
  ];
  const updates = items
    .flatMap((item) => item.updates.map((update) => ({ item, update })))
    .sort((a, b) => b.update.date.localeCompare(a.update.date))
    .slice(0, 8);

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={onBack}
        className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--accent)]"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        All projects
      </button>

      <Card>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1 basis-72">
            <h1 className="heading break-words text-2xl font-semibold sm:text-3xl">
              {project.name}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
              <StatusChip status={project.status} />
              {project.category ? (
                <span className="rounded-full bg-[var(--sunk)] px-3 py-1 text-xs font-medium text-[var(--text)]">
                  {[project.category, project.subcategory]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartMeeting}
              className="button flex items-center gap-2 bg-[var(--sunk)]"
            >
              <Mic size={17} aria-hidden="true" />
              Start meeting
            </button>
            {editable && !editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="button flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
              >
                <Pencil size={16} aria-hidden="true" />
                Edit details
              </button>
            ) : null}
          </div>
        </div>
        {editing ? (
          <div className="mt-6">
            <ProjectForm
              project={project}
              projects={data.projects}
              team={team}
              partners={(data.partners ?? []).map(
                (partner) => partner.organisation || partner.name,
              )}
              onSaved={() => setEditing(false)}
              onCancel={() => setEditing(false)}
              onDeleted={
                actor.isAdmin || leadsProject(project, actor)
                  ? onBack
                  : undefined
              }
            />
          </div>
        ) : (
          <Details project={project} />
        )}
      </Card>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 gap-4">
          <Card
            title="Deliverables and tasks"
            action={
              editable ? (
                <AddButton onClick={() => setAdding({ kind: "deliverable" })}>
                  Add deliverable
                </AddButton>
              ) : null
            }
          >
            <Timeline project={project} items={deliverables} today={today} />
            {deliverables.map((item, index) => (
              <DeliverableBlock
                key={item.key}
                number={index + 1}
                item={item}
                tasks={tasks.filter((task) => task.deliverable?.id === item.id)}
                today={today}
                onOpen={onOpenWork}
                onAdd={() => setAdding({ kind: "task", deliverable: item.id })}
              />
            ))}
            {deliverables.length ? null : <Empty>No deliverables yet.</Empty>}
            {loose.length ? (
              <section className="mt-6">
                <h3 className="font-semibold">Tasks without a deliverable</h3>
                <TaskTable tasks={loose} today={today} onOpen={onOpenWork} />
              </section>
            ) : null}
            <div className="mt-3">
              <AddButton
                onClick={() => setAdding({ kind: "task", deliverable: "" })}
              >
                Add a task without a deliverable
              </AddButton>
            </div>
          </Card>

          <Card title="Latest updates">
            {updates.length ? (
              <ul className="mt-3 space-y-4">
                {updates.map(({ item, update }) => (
                  <li key={update.id} className="flex gap-3 text-sm">
                    <Avatar name={update.by} size={30} />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenWork(item.key)}
                        className="cursor-pointer text-left font-semibold hover:underline"
                      >
                        {item.title}
                      </button>
                      <p className="text-[var(--muted)]">
                        {[short(update.by), update.date, update.status]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {update.note ? (
                        <p className="mt-1 whitespace-pre-wrap break-words">
                          {update.note}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                Updates appear here when someone changes a task or deliverable.
              </Empty>
            )}
          </Card>
        </div>

        <div className="grid min-w-0 gap-4">
          <AiCard>
            <AiSummary
              data={data}
              kind="project"
              subject={project.id}
              ready={aiReady}
            />
          </AiCard>
          <Card title="Staff time">
            {time.length ? (
              <ul className="mt-3 space-y-3 text-sm">
                {time.map(({ name, days }) => (
                  <li key={name} className="flex items-center gap-3">
                    <Avatar name={name} size={30} />
                    <span className="min-w-0 flex-1 truncate">
                      <Name of={name} />
                    </span>
                    <strong>
                      {days} {days === 1 ? "day" : "days"}
                    </strong>
                  </li>
                ))}
                {time.length > 1 ? (
                  <li className="flex justify-between border-t border-[var(--line)] pt-3">
                    Total
                    <strong>{sumDays(time)} days</strong>
                  </li>
                ) : null}
              </ul>
            ) : (
              <Empty>
                Nobody has put time on this yet. People add their own under
                People.
              </Empty>
            )}
          </Card>
          <Card title="Meetings and notes">
            <LinkList
              icon={<FileText size={16} aria-hidden="true" />}
              rows={notes.map((note) => ({
                id: note.id,
                title: note.title,
                detail: note.date,
              }))}
              empty="No meetings yet."
              onOpen={onOpenNote}
            />
          </Card>
          <Card
            title="Brainstorms"
            action={<AddButton onClick={onNewSession}>Start one</AddButton>}
          >
            <LinkList
              icon={<StickyNote size={16} aria-hidden="true" />}
              rows={sessions.map((session) => ({
                id: session.id,
                title: session.title,
                detail: session.updatedAt.slice(0, 10),
              }))}
              empty="No whiteboard sessions yet."
              onOpen={onOpenSession}
            />
          </Card>
          <Card title="Files">
            {files.length ? (
              <ul className="mt-3 space-y-3 text-sm">
                {files.map(({ file, from }, index) => (
                  <li key={file.key ?? `link-${index}`}>
                    <a
                      href={fileHref(file)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start gap-2 font-semibold text-[var(--accent)]"
                    >
                      <Paperclip
                        size={15}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">{file.name}</span>
                    </a>
                    <span className="ml-6 text-[var(--muted)]">{from}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Files added to tasks and notes show up here.</Empty>
            )}
          </Card>
          {papers.length ? (
            <Card title="Papers">
              <LinkList
                icon={<FileText size={16} aria-hidden="true" />}
                rows={papers.map((paper) => ({
                  id: paper.id,
                  title: paper.title,
                  detail: [paper.stage, paper.journal]
                    .filter(Boolean)
                    .join(" · "),
                }))}
                empty=""
                onOpen={onOpenPaper}
              />
            </Card>
          ) : null}
          {events.length ? (
            <Card title="Events">
              <ul className="mt-3 space-y-2 text-sm">
                {events.map((event) => (
                  <li key={event.id}>
                    <span className="font-semibold">{event.title}</span>
                    <span className="block text-[var(--muted)]">
                      {[event.start, event.place].filter(Boolean).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>

      {adding ? (
        <Dialog
          title={adding.kind === "task" ? "Add a task" : "Add a deliverable"}
          guard="touched"
          onClose={() => setAdding(null)}
        >
          <div className="mt-4">
            {adding.kind === "task" ? (
              <TaskForm
                initial={{
                  project: project.id,
                  deliverable: adding.deliverable,
                }}
                projects={data.projects}
                deliverables={data.deliverables}
                team={team}
                onSaved={() => setAdding(null)}
              />
            ) : (
              <DeliverableForm
                projectId={project.id}
                team={team}
                onSaved={() => setAdding(null)}
              />
            )}
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="min-w-0 rounded-3xl bg-[var(--surface)] p-5 sm:p-6"
    >
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="heading text-lg font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const AiCard = ({ children }: { children: ReactNode }) => (
  <div className="rounded-3xl bg-[var(--surface)] px-3 pb-3 -mt-px pt-px">
    {children}
  </div>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="mt-3 text-sm text-[var(--muted)]">{children}</p>
);

function AddButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--sunk)]"
    >
      <Plus size={16} aria-hidden="true" />
      {children}
    </button>
  );
}

function LinkList({
  icon,
  rows,
  empty,
  onOpen,
}: {
  icon: ReactNode;
  rows: Array<{ id: string; title: string; detail: string }>;
  empty: string;
  onOpen: (id: string) => void;
}) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="mt-2 -mx-2">
      {rows.map((row) => (
        <li key={row.id}>
          <button
            type="button"
            onClick={() => onOpen(row.id)}
            className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-2 text-left text-sm hover:bg-[var(--sunk)]"
          >
            <span className="mt-0.5 shrink-0 text-[var(--accent)]">{icon}</span>
            <span className="min-w-0">
              <span className="block break-words font-semibold">
                {row.title}
              </span>
              <span className="text-[var(--muted)]">{row.detail}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Details({ project }: { project: Project }) {
  const facts: Array<[string, string | undefined]> = [
    ["Start date", project.start],
    ["End date", project.end],
    ["Donor", project.donor],
    ["Budget", project.budget],
    ["Location", placeOf(project)],
    [
      "Reporting",
      [
        project.reporting,
        project.nextReport ? `next due ${project.nextReport}` : "",
      ]
        .filter(Boolean)
        .join(", "),
    ],
  ];
  return (
    <>
      <p className="mt-4 max-w-3xl whitespace-pre-wrap leading-7">
        {project.description || (
          <span className="text-[var(--muted)]">Description not set</span>
        )}
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="mt-0.5 break-words font-semibold">
              {value || <NotSet />}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 grid gap-6 border-t border-[var(--line)] pt-5 text-sm md:grid-cols-3">
        <div>
          <h2 className="text-[var(--muted)]">
            {project.coLead ? "Lead and co-lead" : "Lead"}
          </h2>
          <People
            names={[project.lead, project.coLead].filter(
              (name): name is string => Boolean(name),
            )}
          />
          {project.leadOutside ? (
            <p className="mt-2 text-[var(--muted)]">
              {project.lead} is outside the team.{" "}
              {project.coLead
                ? "The co-lead approves work."
                : "Add a co-lead to approve work."}
            </p>
          ) : null}
        </div>
        <div className="md:col-span-2">
          <h2 className="text-[var(--muted)]">Team members</h2>
          <People names={project.members ?? []} />
        </div>
        <Rows label="Partners" rows={project.partners} />
        <Rows label="Consultants" rows={project.consultants} />
        <Rows label="Outputs" rows={project.outputs} />
        <div className="md:col-span-3">
          <h2 className="text-[var(--muted)]">Impact</h2>
          <p className="mt-1 max-w-3xl whitespace-pre-wrap leading-6">
            {project.impact || <NotSet />}
          </p>
          {typeof project.impactProgress === "number" ? (
            <div className="mt-2 flex max-w-sm items-center gap-3">
              <Bar percent={project.impactProgress} />
              <strong>{project.impactProgress}%</strong>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

const NotSet = () => (
  <span className="font-normal text-[var(--muted)]">Not set</span>
);

function People({ names }: { names: string[] }) {
  return names.length ? (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
      {names.map((name) => (
        <li key={name} className="flex items-center gap-2 font-semibold">
          <Avatar name={name} size={28} />
          <Name of={name} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="mt-1">
      <NotSet />
    </p>
  );
}

function Rows({ label, rows = [] }: { label: string; rows?: string[] }) {
  return (
    <div className="min-w-0">
      <h2 className="text-[var(--muted)]">{label}</h2>
      {rows.length ? (
        <ol className="mt-1 list-inside list-decimal space-y-1">
          {rows.map((row) => (
            <li key={row} className="break-words">
              {row}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1">
          <NotSet />
        </p>
      )}
    </div>
  );
}

export function Bar({ percent }: { percent: number }) {
  return (
    <span className="block h-2 min-w-0 flex-1 rounded-full bg-[var(--accent-soft)]">
      <span
        className="block h-full rounded-full bg-[var(--accent)]"
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

function DeliverableBlock({
  number,
  item,
  tasks,
  today,
  onOpen,
  onAdd,
}: {
  number: number;
  item: WorkItem;
  tasks: WorkItem[];
  today: string;
  onOpen: (key: string) => void;
  onAdd: () => void;
}) {
  const short = useShortName();
  const done = tasks.filter((task) => task.stage === "done").length;
  return (
    <section
      aria-label={item.title}
      className="mt-4 rounded-2xl border border-[var(--line)] p-4"
    >
      <button
        type="button"
        onClick={() => onOpen(item.key)}
        className="block w-full cursor-pointer text-left"
      >
        <span className="flex flex-wrap items-start gap-x-3 gap-y-1">
          <span className="heading min-w-0 flex-1 basis-52 break-words font-semibold hover:underline">
            {number}. {item.title}
          </span>
          <StageLabel item={item} today={today} />
        </span>
        <span className="mt-1 block text-sm text-[var(--muted)]">
          {[
            `Budget ${item.budget || "not set"}`,
            item.owner ? short(item.owner) : "No owner yet",
            `Due ${item.due || "not set"}`,
            `${item.progress}%`,
            tasks.length ? `${done} of ${tasks.length} tasks done` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </button>
      {tasks.length ? (
        <TaskTable tasks={tasks} today={today} onOpen={onOpen} />
      ) : null}
      <div className="-ml-3 mt-1">
        <AddButton onClick={onAdd}>Add a task</AddButton>
      </div>
    </section>
  );
}

function StageLabel({ item, today }: { item: WorkItem; today: string }) {
  const late =
    item.due && item.due < today && !["done", "review"].includes(item.stage);
  return (
    <span className="flex shrink-0 items-center gap-2 text-sm font-medium">
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{
          background: stages.find((stage) => stage.id === item.stage)?.color,
        }}
      />
      {stageLabel(item.stage)}
      {late ? (
        <span className="rounded-full bg-[var(--critical-soft)] px-2 py-0.5 text-xs text-[var(--critical)]">
          Overdue
        </span>
      ) : null}
    </span>
  );
}

const columns =
  "sm:grid sm:grid-cols-[minmax(0,1fr)_9rem_9.5rem_7.5rem] sm:items-center sm:gap-3";

/** The activities under a deliverable: who, how far, and where it stands. */
function TaskTable({
  tasks,
  today,
  onOpen,
}: {
  tasks: WorkItem[];
  today: string;
  onOpen: (key: string) => void;
}) {
  return (
    <div className="mt-3 text-sm">
      <div
        aria-hidden="true"
        className={`hidden px-2 pb-1 text-xs text-[var(--muted)] ${columns}`}
      >
        <span>Task</span>
        <span>Team</span>
        <span>Progress</span>
        <span>Status</span>
      </div>
      {tasks.map((task) => {
        const people = [task.owner, ...task.helpers].filter(Boolean);
        return (
          <button
            key={task.key}
            type="button"
            onClick={() => onOpen(task.key)}
            className={`block w-full cursor-pointer space-y-2 rounded-xl border-t border-[var(--line)] px-2 py-3 text-left hover:bg-[var(--sunk)] sm:space-y-0 ${columns}`}
          >
            <span className="block min-w-0 break-words font-semibold">
              {task.title}
              <span className="block text-xs font-normal text-[var(--muted)]">
                Due {task.due || "not set"}
              </span>
            </span>
            <span className="flex items-center -space-x-1.5">
              {people.length ? (
                people.map((name) => (
                  <span
                    key={name}
                    title={name}
                    className="rounded-full ring-2 ring-[var(--surface)]"
                  >
                    <Avatar name={name} size={26} />
                    <span className="sr-only">{name}</span>
                  </span>
                ))
              ) : (
                <span className="text-[var(--muted)]">Nobody yet</span>
              )}
            </span>
            <Trail item={task} />
            <StageLabel item={task} today={today} />
          </button>
        );
      })}
    </div>
  );
}

/** For example 20% → 40%, with the dates when you point at it. */
function Trail({ item }: { item: WorkItem }) {
  const steps = item.trail.slice(-3);
  return (
    <span
      className="block"
      title={item.trail
        .map((step) => `${step.date || "Now"}: ${step.progress}%`)
        .join("\n")}
    >
      {steps.length
        ? steps.map((step, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: steps never move
              key={index}
              className={
                index === steps.length - 1
                  ? "font-semibold"
                  : "text-[var(--muted)]"
              }
            >
              {index ? " → " : ""}
              {step.progress}%
            </span>
          ))
        : `${item.progress}%`}
      <span className="mt-1.5 flex max-w-32">
        <Bar percent={item.progress} />
      </span>
    </span>
  );
}

function Timeline({
  project: { start, end },
  items,
  today,
}: {
  project: Project;
  items: WorkItem[];
  today: string;
}) {
  if (!start || !end) return null;
  // Leaves room after the end marker for work due later than the project ends.
  const place = (day: string) =>
    Math.max(
      0,
      Math.min(
        100,
        (daysBetween(start, day) / Math.max(daysBetween(start, end), 1)) * 90,
      ),
    );
  const dated = items.filter((item) => item.due);
  const late = dated.filter((item) => item.due > end).length;
  return (
    <div className="mt-4 rounded-2xl bg-[var(--sunk)] p-4">
      <div className="relative h-2.5 rounded-full bg-[var(--accent-soft)]">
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
      {late ? (
        <p className="mt-2 text-sm font-medium text-[var(--soon)]">
          {late} due after the project ends. Check the dates.
        </p>
      ) : null}
    </div>
  );
}
