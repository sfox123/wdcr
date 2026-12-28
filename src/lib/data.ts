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
  }>;
  meetings: Array<{
    id: string;
    project: string;
    title: string;
    kind: string;
    source: string;
    date: string;
    summary: string;
  }>;
  tasks: unknown[];
  approvals: unknown[];
};

export function loadHubData(): HubExport {
  const file = join(process.cwd(), "private", "wdcr-hub-export.json");
  return JSON.parse(readFileSync(file, "utf8")) as HubExport;
}
