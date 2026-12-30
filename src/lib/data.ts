import { readFileSync } from "node:fs";
import { join } from "node:path";

/** A conference, workshop or similar. Both dates are always set. */
export type TeamEvent = {
  id: string;
  title: string;
  kind: string;
  start: string;
  end: string;
  place: string;
  link: string;
  project: string;
  people: string[];
  notes: string;
  by: string;
  byEmail: string;
};

/** A note on the whiteboard. Position is in whiteboard pixels. */
export type Idea = {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
  /** Keys are people who like it, written as in `personKey`. */
  likes: Record<string, boolean>;
  by: string;
  byEmail: string;
  createdAt: string;
};

/** The latest AI draft for a project or person. */
export type Summary = {
  /** "project-<id>" or "person-<personKey>" */
  id: string;
  text: string;
  createdAt: string;
  by: string;
};

export type HubExport = {
  exportedOn: string;
  config: { team: { members: string[] } };
  projects: Array<{
    id: string;
    name: string;
    description?: string;
    owner?: string;
    status?: string;
    start?: string;
    end?: string;
    reporting?: string;
    nextReport?: string;
    lead?: string;
    creator?: string;
    creatorEmail?: string;
  }>;
  deliverables: Array<{
    id: string;
    project: string;
    title: string;
    type: string;
    owner: string;
    due: string;
    status: string;
    progress: number;
    notes: string;
    createdAt?: string;
    ownerEmail?: string;
    creatorEmail?: string;
    blockedReason?: string;
  }>;
  updates: Array<{
    id: string;
    deliverable: string;
    project: string;
    by: string;
    date: string;
    note: string;
    progress: number;
    status: string;
    task?: string;
    createdAt?: string;
    files?: Array<{ name: string; key?: string; url?: string }>;
  }>;
  meetings: Array<{
    id: string;
    project: string;
    title: string;
    kind: string;
    source: string;
    date: string;
    summary: string;
    body?: string;
    attachmentName?: string;
    attachmentKey?: string;
    authorName?: string;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    project: string;
    owner: string;
    ownerEmail?: string;
    due: string;
    status: "open" | "assigned" | "doing" | "blocked" | "submitted" | "done";
    creatorName?: string;
    creatorEmail?: string;
    progress?: number;
    note?: string;
    notes?: string;
    blockedReason?: string;
    attachmentName?: string;
    attachmentKey?: string;
    submittedAt?: string;
    approvedAt?: string;
    approvedBy?: string;
  }>;
  approvals: unknown[];
  avatars?: Array<{ person: string; seed: number }>;
  events?: TeamEvent[];
  ideas?: Idea[];
  summaries?: Summary[];
};

export function loadHubData(): HubExport {
  const file = join(process.cwd(), "private", "wdcr-hub-export.json");
  return JSON.parse(readFileSync(file, "utf8")) as HubExport;
}
