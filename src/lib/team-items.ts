import { z } from "zod";
import type { Actor } from "./work";

export const eventKinds = [
  "Conference",
  "Workshop",
  "Training",
  "Webinar",
  "Other",
] as const;

export const ideaColors = [
  { id: "yellow", label: "Yellow", tint: "var(--pop-soft)" },
  { id: "pink", label: "Pink", tint: "var(--tint-pink)" },
  { id: "blue", label: "Blue", tint: "var(--tint-sky)" },
  { id: "green", label: "Green", tint: "var(--tint-mint)" },
  { id: "purple", label: "Purple", tint: "var(--tint-lilac)" },
] as const;

export const BOARD = { width: 1800, height: 1100 };
export const NOTE = { width: 208, height: 176 };

const id = z.string().min(1).max(80);
const day = z.iso.date();

export const eventSchema = z
  .object({
    id: id.optional(),
    title: z.string().trim().min(2).max(180),
    kind: z.enum(eventKinds),
    start: day,
    end: day,
    place: z.string().trim().max(180),
    link: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(2000)]),
    project: z.string().max(80),
    people: z.array(z.string().max(120)).max(100),
    notes: z.string().trim().max(4000),
    /** Who gets the details by email. Not stored. */
    email: z.enum(["people", "everyone", "nobody"]).optional(),
  })
  // Also keeps the calendar from drawing years of one event.
  .refine(
    ({ start, end }) =>
      end >= start && Date.parse(end) - Date.parse(start) <= 60 * 864e5,
  );
export type EventInput = z.infer<typeof eventSchema>;

export const ideaSchema = z.object({
  id: id.optional(),
  text: z.string().trim().min(1).max(280),
  color: z.enum(ideaColors.map((color) => color.id)),
  x: z
    .number()
    .int()
    .min(0)
    .max(BOARD.width - NOTE.width),
  y: z
    .number()
    .int()
    .min(0)
    .max(BOARD.height - NOTE.height),
});
export type IdeaInput = z.infer<typeof ideaSchema>;

export const placeSchema = ideaSchema.pick({ x: true, y: true }).extend({ id });

/** Events and ideas can be changed by whoever added them, or an admin. */
export const canManage = (item: { byEmail: string }, actor: Actor) =>
  actor.isAdmin || item.byEmail.toLowerCase() === actor.email.toLowerCase();

export const clampPlace = (x: number, y: number) => ({
  x: Math.round(Math.max(0, Math.min(BOARD.width - NOTE.width, x))),
  y: Math.round(Math.max(0, Math.min(BOARD.height - NOTE.height, y))),
});

/** The first gap for a new note, reading left to right from the top. */
export function freePlace(ideas: Array<{ x: number; y: number }>) {
  const gap = 24;
  for (let y = gap; y <= BOARD.height - NOTE.height; y += NOTE.height + gap) {
    for (let x = gap; x <= BOARD.width - NOTE.width; x += NOTE.width + gap) {
      const taken = ideas.some(
        (idea) =>
          Math.abs(idea.x - x) < NOTE.width &&
          Math.abs(idea.y - y) < NOTE.height,
      );
      if (!taken) return { x, y };
    }
  }
  return { x: gap, y: gap };
}
