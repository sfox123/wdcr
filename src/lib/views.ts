import type { View } from "@/components/dashboard";

const views = new Set<string>([
  "overview",
  "projects",
  "deliverables",
  "board",
  "calendar",
  "notes",
  "people",
  "whiteboard",
] satisfies View[]);

/** The page named in a link, or the Overview if there is no such page. */
export function toView(name?: string): View {
  // Links saved while the board was called Actions still work.
  if (name === "actions") return "board";
  return name && views.has(name) ? (name as View) : "overview";
}
