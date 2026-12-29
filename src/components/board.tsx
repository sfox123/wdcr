"use client";

import {
  type CollisionDetection,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardCode,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CalendarDays, GripVertical, Paperclip, Plus } from "lucide-react";
import { startTransition, useEffect, useOptimistic, useState } from "react";
import { saveWorkAction } from "@/app/work-actions";
import { relativeDay } from "@/lib/dates";
import {
  type Actor,
  checkMove,
  isOwner,
  needsInput,
  type Stage,
  stageLabel,
  stages,
  type WorkItem,
  workErrors,
} from "@/lib/work";

const collision: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args);

/** Left and right arrows jump a whole column. */
const keyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { currentCoordinates, context },
) => {
  const step =
    event.code === KeyboardCode.Right
      ? 1
      : event.code === KeyboardCode.Left
        ? -1
        : 0;
  if (!step) return currentCoordinates;
  event.preventDefault();
  const from = stages.findIndex((stage) => stage.id === context.over?.id);
  const next = stages[from + step];
  const rect = next && context.droppableRects.get(next.id);
  return rect ? { x: rect.left + 8, y: rect.top + 48 } : currentCoordinates;
};

export function Board({
  items,
  actor,
  today,
  query,
  onOpen,
}: {
  items: WorkItem[];
  actor: Actor;
  today: string;
  query: string;
  onOpen: (key: string, stage?: Stage) => void;
}) {
  const [mineOnly, setMineOnly] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [shown, moveNow] = useOptimistic(
    items,
    (current, move: { key: string; stage: Stage }) =>
      current.map((item) =>
        item.key === move.key ? { ...item, stage: move.stage } : item,
      ),
  );
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );

  const projects = [
    ...new Map(
      items.flatMap((item) =>
        item.project ? [[item.project.id, item.project.name] as const] : [],
      ),
    ),
  ];
  const visible = shown.filter(
    (item) =>
      (!mineOnly || isOwner(item, actor)) &&
      (!projectId || item.project?.id === projectId) &&
      `${item.title} ${item.owner} ${item.project?.name ?? ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const dragging = shown.find((item) => item.key === draggingKey);

  const drop = ({ active, over }: DragEndEvent) => {
    setDraggingKey(null);
    const item = items.find((candidate) => candidate.key === active.id);
    const stage = over?.id as Stage | undefined;
    if (!item || !stage || stage === item.stage) return;
    setMessage("");

    const error = checkMove(item, stage, actor, { note: "", hasFile: false });
    if (error && needsInput(error)) {
      onOpen(item.key, stage);
      return;
    }
    if (error) {
      setMessage(workErrors[error]);
      return;
    }
    startTransition(async () => {
      moveNow({ key: item.key, stage });
      const result = await saveWorkAction({
        kind: item.kind,
        id: item.id,
        stage,
      }).catch(() => ({ ok: false, error: "failed" }) as const);
      setMessage(
        result.ok
          ? `Moved “${item.title}” to ${stageLabel(stage)}.`
          : workErrors[result.error],
      );
    });
  };

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <fieldset className="flex rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1">
          <legend className="sr-only">Whose work to show</legend>
          {[
            { label: "Everyone", mine: false },
            { label: "Only mine", mine: true },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={mineOnly === option.mine}
              onClick={() => setMineOnly(option.mine)}
              className={`cursor-pointer rounded px-4 py-2 text-sm font-semibold ${
                mineOnly === option.mine
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : ""
              }`}
            >
              {option.label}
            </button>
          ))}
        </fieldset>
        <select
          aria-label="Filter by project"
          value={projectId}
          onChange={(event) => setProjectId(event.target.value)}
          className="field max-w-60"
        >
          <option value="">All projects</option>
          {projects.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <a
          href="/quick?tab=task"
          className="flex items-center gap-2 rounded-xl bg-[var(--pop)] px-4 py-2.5 text-sm font-bold text-[var(--on-pop)] sm:ml-auto"
        >
          <Plus size={18} aria-hidden="true" />
          Add a task
        </a>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        Drag a card to move it, or click it to add notes, files and updates.
      </p>
      <p
        role="status"
        className={
          message
            ? "pop pointer-events-none fixed inset-x-4 bottom-5 z-10 mx-auto w-fit rounded-xl bg-[#14142b] px-5 py-3 font-semibold text-white shadow-xl ring-1 ring-white/30"
            : ""
        }
      >
        {message}
      </p>

      <DndContext
        id="work-board"
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={({ active }) => setDraggingKey(String(active.id))}
        onDragCancel={() => setDraggingKey(null)}
        onDragEnd={drop}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Press space to pick up the card, left and right arrows to change column, space to drop, escape to cancel.",
          },
        }}
      >
        <div className="mt-4 grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-4">
          {stages.map((stage) => (
            <Column
              key={stage.id}
              stage={stage}
              items={visible.filter((item) => item.stage === stage.id)}
              today={today}
              onOpen={onOpen}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {dragging ? (
            <div className="rotate-2 rounded-xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 shadow-xl">
              <CardBody item={dragging} today={today} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}

function Column({
  stage,
  items,
  today,
  onOpen,
}: {
  stage: (typeof stages)[number];
  items: WorkItem[];
  today: string;
  onOpen: (key: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  return (
    <section
      ref={setNodeRef}
      aria-label={stage.label}
      className={`min-h-72 rounded-xl border-t-4 p-3 ${isOver ? "bg-[var(--accent-soft)]" : "bg-[var(--sunk)]"}`}
      style={{ borderColor: stage.color }}
    >
      <h2 className="heading flex items-baseline justify-between px-1 text-xl font-bold">
        {stage.label}
        <span className="text-base text-[var(--muted)]">{items.length}</span>
      </h2>
      <div className="mt-3 space-y-3">
        {items.map((item) => (
          <Card key={item.key} item={item} today={today} onOpen={onOpen} />
        ))}
        {items.length ? null : (
          <p className="px-1 py-6 text-sm text-[var(--muted)]">Nothing here</p>
        )}
      </div>
    </section>
  );
}

function Card({
  item,
  today,
  onOpen,
}: {
  item: WorkItem;
  today: string;
  onOpen: (key: string) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } =
    useDraggable({ id: item.key });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      className={`relative cursor-grab rounded-xl border border-[var(--line)] bg-[var(--surface)] ${isDragging ? "opacity-30" : ""}`}
    >
      <button
        type="button"
        onClick={() => onOpen(item.key)}
        className="block w-full cursor-pointer rounded-xl p-4 pr-10 text-left"
      >
        <CardBody item={item} today={today} />
      </button>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        aria-label={`Move ${item.title}`}
        className="absolute right-1 top-2 grid h-9 w-8 cursor-grab place-items-center text-[var(--muted)]"
      >
        <GripVertical size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

function CardBody({ item, today }: { item: WorkItem; today: string }) {
  const late =
    item.due && item.due < today && !["done", "review"].includes(item.stage);
  return (
    <>
      <span className="block text-xs font-semibold text-[var(--accent)]">
        {item.kind === "task" ? "Task" : "Deliverable"}
        {item.project ? ` · ${item.project.name}` : ""}
      </span>
      <span className="mt-1 block break-words font-semibold leading-snug">
        {item.title}
      </span>
      {item.stage === "blocked" && item.blockedReason ? (
        <span className="mt-2 block text-sm text-[var(--critical)]">
          {item.blockedReason}
        </span>
      ) : null}
      <span className="mt-2 block text-sm text-[var(--muted)]">
        {item.owner || "No owner yet"}
      </span>
      <span
        className={`mt-2 flex items-center gap-1.5 text-sm ${late ? "font-semibold text-[var(--critical)]" : "text-[var(--muted)]"}`}
      >
        <CalendarDays size={15} aria-hidden="true" />
        {item.due
          ? `${late ? "Overdue, was due" : "Due"} ${relativeDay(today, item.due)}`
          : "Due date not set"}
        {item.files.length ? (
          <span className="ml-auto flex items-center gap-1">
            <Paperclip size={14} aria-hidden="true" />
            {item.files.length}
            <span className="sr-only">files</span>
          </span>
        ) : null}
      </span>
      <span className="mt-3 block h-1.5 rounded bg-[var(--sunk)]">
        <span
          className="block h-full rounded bg-[var(--accent)]"
          style={{ width: `${item.progress}%` }}
        />
      </span>
      <span className="sr-only">{item.progress}% complete</span>
    </>
  );
}
