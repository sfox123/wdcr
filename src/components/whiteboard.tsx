"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  GripVertical,
  Heart,
  Lightbulb,
  ListPlus,
  Pencil,
  Plus,
} from "lucide-react";
import {
  startTransition,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { Dictate } from "@/components/dictate";
import { askToDelete, notify } from "@/components/feedback";
import { useHubActions } from "@/components/hub-actions";
import { Name } from "@/components/names";
import type { Idea } from "@/lib/data";
import { personKey } from "@/lib/people";
import {
  BOARD,
  canManage,
  clampPlace,
  freePlace,
  ideaColors,
  ideaSchema,
  NOTE,
} from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const asTitle = (idea: Idea) => idea.text.replace(/\s+/g, " ").slice(0, 180);

const tintOf = (color: string) =>
  ideaColors.find((item) => item.id === color)?.tint ?? ideaColors[0].tint;

/** Loose sticky notes. Any of them can grow into a brainstorm. */
export function Whiteboard({
  ideas,
  actor,
  onBrainstorm,
  onMakeTask,
}: {
  ideas: Idea[];
  actor: Actor;
  onBrainstorm: (title: string) => void;
  onMakeTask: (title: string) => void;
}) {
  const { moveIdea, likeIdea } = useHubActions();
  const [editing, setEditing] = useState<Idea | "new" | null>(null);
  const [shown, change] = useOptimistic(
    ideas,
    (current, next: Partial<Idea> & { id: string }) =>
      current.map((idea) =>
        idea.id === next.id ? { ...idea, ...next } : idea,
      ),
  );
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor),
  );
  const me = personKey(actor.name);

  const save = (
    next: Partial<Idea> & { id: string },
    work: () => Promise<boolean>,
  ) =>
    startTransition(async () => {
      change(next);
      const ok = await work().catch(() => false);
      if (!ok) notify("That did not save. Refresh and try again.", "error");
    });

  return (
    <section className="mt-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="button flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <Plus size={18} aria-hidden="true" />
          Add an idea
        </button>
        <p className="text-sm text-[var(--muted)]">
          Drag notes to group them. Everyone on the team sees this board.
        </p>
      </div>
      <DndContext
        sensors={sensors}
        onDragEnd={({ active, delta }) => {
          const idea = shown.find((item) => item.id === active.id);
          if (!idea || (!delta.x && !delta.y)) return;
          const place = clampPlace(idea.x + delta.x, idea.y + delta.y);
          save({ id: idea.id, ...place }, () =>
            moveIdea({ id: idea.id, ...place }),
          );
        }}
      >
        <div className="mt-2 h-[70dvh] min-h-96 overflow-auto rounded-3xl bg-[var(--surface)]">
          <div
            className="dots relative"
            style={{ width: BOARD.width, height: BOARD.height }}
          >
            {shown.length ? null : (
              <p className="sticky left-0 max-w-sm p-8 text-[var(--muted)]">
                The board is empty. Add the first idea, however small.
              </p>
            )}
            {shown.map((idea) => (
              <Note
                key={idea.id}
                idea={idea}
                liked={Boolean(idea.likes[me])}
                editable={canManage(idea, actor)}
                onEdit={() => setEditing(idea)}
                onBrainstorm={() => onBrainstorm(asTitle(idea))}
                onMakeTask={() => onMakeTask(asTitle(idea))}
                onLike={() => {
                  const liked = !idea.likes[me];
                  const { [me]: _, ...others } = idea.likes;
                  save(
                    {
                      id: idea.id,
                      likes: liked ? { ...others, [me]: true } : others,
                    },
                    () => likeIdea({ id: idea.id, liked }),
                  );
                }}
              />
            ))}
          </div>
        </div>
      </DndContext>
      {editing ? (
        <IdeaDialog
          idea={editing === "new" ? undefined : editing}
          place={freePlace(ideas)}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  );
}

function Note({
  idea,
  liked,
  editable,
  onEdit,
  onLike,
  onBrainstorm,
  onMakeTask,
}: {
  idea: Idea;
  liked: boolean;
  editable: boolean;
  onEdit: () => void;
  onLike: () => void;
  onBrainstorm: () => void;
  onMakeTask: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    isDragging,
  } = useDraggable({ id: idea.id });
  const likes = Object.keys(idea.likes).length;
  return (
    <article
      ref={setNodeRef}
      {...listeners}
      className={`absolute flex cursor-grab flex-col rounded-2xl p-3 shadow-md ${isDragging ? "z-10 shadow-xl" : ""}`}
      style={{
        left: idea.x,
        top: idea.y,
        width: NOTE.width,
        height: NOTE.height,
        background: tintOf(idea.color),
        transform: transform
          ? `translate(${transform.x}px, ${transform.y}px)`
          : undefined,
      }}
    >
      <div className="flex items-center gap-2 text-xs">
        <Avatar name={idea.by} size={22} />
        <span className="min-w-0 flex-1 truncate">
          <Name of={idea.by} />
        </span>
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          aria-label={`Move note: ${idea.text.slice(0, 40)}`}
          className="grid h-7 w-7 cursor-grab place-items-center rounded-full"
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-1 min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words text-sm font-medium leading-5">
        {idea.text}
      </p>
      <div className="mt-1 flex items-center gap-1 text-xs">
        <button
          type="button"
          onClick={onLike}
          aria-pressed={liked}
          aria-label={`Like, ${likes} so far`}
          className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2 font-semibold"
        >
          <Heart
            size={16}
            fill={liked ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {likes}
        </button>
        <button
          type="button"
          onClick={onMakeTask}
          title="Make a task"
          aria-label="Make a task"
          className="flex h-8 items-center gap-1.5 rounded-full px-2 font-semibold"
        >
          <ListPlus size={16} aria-hidden="true" />
          Task
        </button>
        <button
          type="button"
          onClick={onBrainstorm}
          aria-label="Brainstorm this idea"
          title="Brainstorm this idea"
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full"
        >
          <Lightbulb size={16} aria-hidden="true" />
        </button>
        {editable ? (
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit note"
            className="ml-auto grid h-8 w-8 cursor-pointer place-items-center rounded-full"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}

function IdeaDialog({
  idea,
  place,
  onClose,
}: {
  idea?: Idea;
  place: { x: number; y: number };
  onClose: () => void;
}) {
  const { saveIdea, removeIdea } = useHubActions();
  const words = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();
  const finish = (work: () => Promise<boolean>, done: string) =>
    startSaving(async () => {
      if (await work().catch(() => false)) {
        onClose();
        notify(done);
      } else setMessage("That did not save. Please try again.");
    });

  return (
    <Dialog
      title={idea ? "Edit idea" : "Add an idea"}
      guard="touched"
      onClose={onClose}
    >
      <form
        className="mt-4 grid gap-4 text-sm font-semibold"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const parsed = ideaSchema.safeParse({
            id: idea?.id,
            text: form.get("text"),
            color: form.get("color"),
            x: idea?.x ?? place.x,
            y: idea?.y ?? place.y,
          });
          if (!parsed.success) setMessage("Write your idea first.");
          else
            finish(
              () => saveIdea(parsed.data),
              idea ? "Idea saved." : "Idea added.",
            );
        }}
      >
        <label>
          Your idea
          <textarea
            ref={words}
            name="text"
            required
            rows={4}
            maxLength={280}
            defaultValue={idea?.text}
            className="field mt-1.5"
          />
        </label>
        <Dictate
          onWords={(said) => {
            if (words.current)
              words.current.value = `${words.current.value} ${said}`
                .trim()
                .slice(0, 280);
          }}
        />
        <fieldset>
          <legend>Colour</legend>
          <div className="mt-2 flex gap-3">
            {ideaColors.map((color) => (
              <label key={color.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={color.id}
                  defaultChecked={color.id === (idea?.color ?? "yellow")}
                  className="peer sr-only"
                />
                <span
                  title={color.label}
                  className="block h-10 w-10 rounded-full ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)] peer-checked:ring-2 peer-focus-visible:ring-4"
                  style={{ background: color.tint }}
                />
                <span className="sr-only">{color.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="button bg-[var(--accent)] text-[var(--on-accent)]"
          >
            {saving ? "Saving…" : idea ? "Save idea" : "Add to board"}
          </button>
          {idea ? (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (await askToDelete("this idea"))
                  finish(() => removeIdea(idea.id), "Idea deleted.");
              }}
              className="button text-[var(--critical)]"
            >
              Delete
            </button>
          ) : null}
        </div>
        <p role="status" className="text-[var(--critical)]">
          {message}
        </p>
      </form>
    </Dialog>
  );
}
