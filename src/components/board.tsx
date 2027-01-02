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
import {
  CalendarDays,
  FileText,
  GripVertical,
  MessageCircle,
  Plus,
} from "lucide-react";
import { startTransition, useEffect, useOptimistic, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useHubActions } from "@/components/hub-actions";
import { Name } from "@/components/names";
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

const DONE_LIMIT = 4;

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
  onAdd,
}: {
  /** Tasks only; deliverables live on their project's page. */
  items: WorkItem[];
  actor: Actor;
  today: string;
  query: string;
  onOpen: (key: string, stage?: Stage) => void;
  onAdd: () => void;
}) {
  const { saveWork } = useHubActions();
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
      `${item.title} ${item.owner} ${item.helpers.join(" ")} ${item.project?.name ?? ""} ${item.deliverable?.title ?? ""}`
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
      const result = await saveWork({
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
        <fieldset className="flex rounded-full bg-[var(--surface)] p-1">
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
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${
                mineOnly === option.mine
                  ? "bg-[var(--pop)] text-[var(--on-pop)]"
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
          className="field max-w-60 rounded-full! border-transparent! text-sm!"
        >
          <option value="">All projects</option>
          {projects.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onAdd}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--pop)] px-5 py-2.5 text-sm font-semibold text-[var(--on-pop)] sm:ml-auto"
        >
          <Plus size={18} aria-hidden="true" />
          Add a task
        </button>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">
        Drag a card to move it, or click it to add notes, files and updates.
      </p>
      <p
        role="status"
        className={
          message
            ? "pop pointer-events-none fixed inset-x-4 bottom-5 z-10 mx-auto w-fit rounded-full bg-[var(--ink)] px-5 py-3 font-semibold text-white shadow-xl ring-1 ring-white/30"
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
            <div className="rotate-2 rounded-2xl bg-[var(--surface)] p-4 shadow-xl">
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
  const [showAll, setShowAll] = useState(false);
  // Finished work piles up over the months: newest first, the rest on request.
  const newest = stage.id === "done" ? items.toReversed() : items;
  const shown =
    stage.id === "done" && !showAll ? newest.slice(0, DONE_LIMIT) : newest;
  return (
    <section
      ref={setNodeRef}
      aria-label={stage.label}
      className={`min-h-72 rounded-3xl p-3 ${isOver ? "ring-3 ring-[var(--accent)] ring-inset" : ""}`}
      style={{ background: stage.tint }}
    >
      <h2 className="heading flex items-center gap-2 px-2 pt-1 font-semibold">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ background: stage.color }}
        />
        {stage.label}
        <span className="ml-auto text-sm font-medium">{items.length}</span>
      </h2>
      <div className="mt-3 space-y-3">
        {shown.map((item) => (
          <Card key={item.key} item={item} today={today} onOpen={onOpen} />
        ))}
        {stage.id === "done" && items.length > DONE_LIMIT ? (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
            className="w-full cursor-pointer rounded-2xl py-2 text-sm font-semibold"
          >
            {showAll ? "Show fewer" : `Show all ${items.length}`}
          </button>
        ) : null}
        {items.length ? null : (
          <p className="px-2 py-6 text-sm">Nothing here</p>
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
      className={`lift relative cursor-grab rounded-2xl bg-[var(--surface)] ${isDragging ? "opacity-30" : ""}`}
    >
      <button
        type="button"
        onClick={() => onOpen(item.key)}
        className="block w-full cursor-pointer rounded-2xl p-4 text-left"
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
      <span className="flex flex-wrap gap-1.5 pr-7 text-xs font-medium">
        <span className="line-clamp-2 rounded-xl bg-[var(--accent-soft)] px-2.5 py-1 text-[var(--accent)]">
          {item.project?.name ?? "No project"}
        </span>
        {late ? (
          <span className="rounded-full bg-[var(--critical-soft)] px-2.5 py-1 text-[var(--critical)]">
            Overdue
          </span>
        ) : null}
      </span>
      <span className="mt-2.5 block break-words font-semibold leading-snug">
        {item.title}
      </span>
      {item.deliverable ? (
        <span className="mt-1 block text-xs text-[var(--muted)]">
          {item.deliverable.title}
        </span>
      ) : null}
      {item.stage === "blocked" && item.blockedReason ? (
        <span className="mt-2 block text-sm text-[var(--critical)]">
          {item.blockedReason}
        </span>
      ) : item.content ? (
        <span className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">
          {item.content}
        </span>
      ) : null}
      <span className="mt-3 flex items-center gap-1.5 text-xs text-[var(--muted)]">
        <CalendarDays size={14} aria-hidden="true" />
        {item.due && item.stage === "done"
          ? `Due date ${item.due}`
          : item.due
            ? `${item.due < today ? "Was due" : "Due"} ${relativeDay(today, item.due)}`
            : "Due date not set"}
      </span>
      <span className="mt-3 flex justify-between text-xs text-[var(--muted)]">
        <span>Progress</span>
        <span>{item.progress}%</span>
      </span>
      <span className="mt-1.5 block h-1.5 rounded-full bg-[var(--accent-soft)]">
        <span
          className="block h-full rounded-full bg-[var(--accent)]"
          style={{ width: `${item.progress}%` }}
        />
      </span>
      <span className="mt-3 flex items-center gap-2 text-xs text-[var(--muted)]">
        <Avatar name={item.owner} size={26} label={!item.owner} />
        {item.owner && !item.helpers.length ? <Name of={item.owner} /> : null}
        {item.owner && item.helpers.length ? (
          <span className="sr-only">{item.owner}</span>
        ) : null}
        {item.helpers.map((name) => (
          <span key={name} title={name} className="-ml-3">
            <Avatar name={name} size={26} />
            <span className="sr-only">and {name}</span>
          </span>
        ))}
        <span className="ml-auto flex items-center gap-1 rounded-full bg-[var(--sunk)] px-2 py-1">
          <FileText size={13} aria-hidden="true" />
          {item.files.length}
          <span className="sr-only">files</span>
        </span>
        <span className="flex items-center gap-1 rounded-full bg-[var(--sunk)] px-2 py-1">
          <MessageCircle size={13} aria-hidden="true" />
          {item.updates.length}
          <span className="sr-only">updates</span>
        </span>
      </span>
    </>
  );
}
