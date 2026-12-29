import { readFileSync } from "node:fs";
import { join } from "node:path";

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
};

export function loadHubData(): HubExport {
  const file = join(process.cwd(), "private", "wdcr-hub-export.json");
  return JSON.parse(readFileSync(file, "utf8")) as HubExport;
}
