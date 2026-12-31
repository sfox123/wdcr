import { z } from "zod";

/** Pictures and web embeds are left out: they are large or load other sites. */
const kinds = [
  "rectangle",
  "diamond",
  "ellipse",
  "arrow",
  "line",
  "freedraw",
  "text",
  "frame",
] as const;

/** One thing drawn on the whiteboard, as Excalidraw describes it. */
export const elementSchema = z.looseObject({
  id: z.string().min(1).max(80),
  type: z.enum(kinds),
  version: z.number().int().min(0),
  versionNonce: z.number(),
  updated: z.number().default(0),
  isDeleted: z.boolean().default(false),
});
export type SceneElement = z.infer<typeof elementSchema>;

export const canShare = (element: { type: string }) =>
  (kinds as readonly string[]).includes(element.type);

export type Scene = { rev: number; elements: SceneElement[] };

const DAY = 864e5;

/**
 * Joins two people's drawings. For each element the later version wins, with
 * the same tie-break as Excalidraw, so every browser ends up with one result.
 */
export function mergeScene(
  saved: SceneElement[],
  incoming: SceneElement[],
  now: number,
): SceneElement[] {
  const all = new Map(saved.map((element) => [element.id, element]));
  for (const element of incoming) {
    const known = all.get(element.id);
    if (
      !known ||
      element.version > known.version ||
      (element.version === known.version &&
        element.versionNonce < known.versionNonce)
    )
      all.set(element.id, element);
  }
  // A deletion is remembered for a day, so open boards hear about it.
  return [...all.values()].filter(
    (element) => !element.isDeleted || element.updated > now - DAY,
  );
}
