import type { View } from "@/components/dashboard";

const views = new Set<string>([
  "overview",
  "projects",
  "board",
  "calendar",
  "journal",
  "notes",
  "people",
  "whiteboard",
  "partners",
] satisfies View[]);

/** The page named in a link, or the Overview if there is no such page. */
export function toView(name?: string): View {
  // Links saved while the board was called Actions still work.
  if (name === "actions") return "board";
  // Deliverables are listed inside their projects.
  if (name === "deliverables") return "projects";
  return name && views.has(name) ? (name as View) : "overview";
}
