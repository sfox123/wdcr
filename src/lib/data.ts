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

/** A saved whiteboard session. Its drawing is stored and loaded separately. */
export type BoardSession = {
  id: string;
  title: string;
  project: string;
  by: string;
  byEmail: string;
  people: string[];
  createdAt: string;
  updatedAt: string;
};

/** What someone does and how their time is shared out. */
export type Profile = {
  person: string;
  title: string;
  /** A project id, or no project and a label such as "Leave" or "Admin". */
  time: Array<{
    project: string;
    label: string;
    days?: number;
    /** How time was kept before it was counted in days. */
    percent?: number;
  }>;
  updatedAt: string;
  updatedBy: string;
};

/** A paper someone in the group is writing. */
export type Article = {
  id: string;
  title: string;
  journal: string;
  lead: string;
  /** In the order they appear on the paper. */
  coAuthors: string[];
  deadline: string;
  stage: string;
  /** Where the draft can be read, on OneDrive or SharePoint. */
  link: string;
  reviewers: string[];
  project: string;
  notes: string;
  by: string;
  byEmail: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
};

/** A person or organisation the group works with. */
export type Partner = {
  id: string;
  name: string;
  organisation: string;
  department: string;
  role: string;
  country: string;
  email: string;
  phone: string;
  link: string;
  projects: string[];
  notes: string;
  by: string;
  byEmail: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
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
    /** The lead does not use the hub, so the co-lead approves work. */
    leadOutside?: boolean;
    coLead?: string;
    creator?: string;
    creatorEmail?: string;
    members?: string[];
    category?: string;
    subcategory?: string;
    donor?: string;
    budget?: string;
    countries?: string[];
    /** A town or region, typed freely. */
    location?: string;
    partners?: string[];
    consultants?: string[];
    outputs?: string[];
    impact?: string;
    /** How far the impact has been reached, or null if nobody has said. */
    impactProgress?: number | null;
    createdAt?: string;
    updatedAt?: string;
    updatedBy?: string;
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
    budget?: string;
    updatedAt?: string;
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
    authorEmail?: string;
    with?: string;
    /** The text is left out of the page and read when the note is opened. */
    hasBody?: boolean;
    createdAt?: string;
    updatedAt?: string;
    updatedBy?: string;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    project: string;
    /** The deliverable this is a step towards, if any. */
    deliverable?: string;
    /** People working on it besides the owner. */
    helpers?: string[];
    updatedAt?: string;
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
  sessions?: BoardSession[];
  profiles?: Profile[];
  articles?: Article[];
  partners?: Partner[];
  /** What the group does, shown at the top of the Overview. */
  about?: string;
};

export function loadHubData(): HubExport {
  const file = join(process.cwd(), "private", "wdcr-hub-export.json");
  return JSON.parse(readFileSync(file, "utf8")) as HubExport;
}
