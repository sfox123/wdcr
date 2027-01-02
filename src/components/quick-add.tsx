"use client";

import { Mic } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { NoteForm } from "@/components/notes";
import {
  DeliverableForm,
  ProjectForm,
  TaskForm,
} from "@/components/record-forms";
import type { HubExport } from "@/lib/data";

const tabs = ["task", "project", "deliverable", "note"] as const;
export type QuickTab = (typeof tabs)[number];
const labels: Record<QuickTab, string> = {
  task: "Task",
  project: "Project",
  deliverable: "Deliverable",
  note: "Meeting or note",
};

export const toQuickTab = (name: string): QuickTab =>
  tabs.find((tab) => tab === name) ?? "task";

export function QuickAdd({
  data,
  today,
  aiReady,
  initialTab,
  title,
  meetingOn,
  onStartMeeting,
  onDone,
  onClose,
}: {
  data: HubExport;
  today: string;
  aiReady: boolean;
  initialTab: QuickTab;
  title?: string;
  meetingOn: boolean;
  onStartMeeting: () => void;
  /** `id` is the project to show, or the new record for other kinds. */
  onDone: (tab: QuickTab, id: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState(initialTab);
  const team = data.config.team.members;
  const { projects, deliverables } = data;
  return (
    <Dialog title="Quick add" wide guard="touched" onClose={onClose}>
      <fieldset className="mt-4 flex flex-wrap gap-2">
        <legend className="sr-only">What to add</legend>
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`min-h-11 cursor-pointer rounded-full px-5 text-sm font-semibold ${tab === name ? "bg-[var(--pop)] text-[var(--on-pop)]" : "bg-[var(--sunk)]"}`}
          >
            {labels[name]}
          </button>
        ))}
      </fieldset>
      <div className="mt-6">
        {tab === "task" ? (
          <TaskForm
            initial={{ title }}
            projects={projects}
            deliverables={deliverables}
            team={team}
            onSaved={(id) => onDone(tab, id)}
          />
        ) : null}
        {tab === "project" ? (
          <ProjectForm
            partners={(data.partners ?? []).map(
              (partner) => partner.organisation || partner.name,
            )}
            projects={projects}
            team={team}
            onSaved={(id) => onDone(tab, id)}
          />
        ) : null}
        {tab === "deliverable" ? (
          <DeliverableForm
            projects={projects}
            team={team}
            onSaved={(_, projectId) => onDone(tab, projectId)}
          />
        ) : null}
        {tab === "note" ? (
          <>
            {meetingOn ? null : (
              <button
                type="button"
                onClick={onStartMeeting}
                className="mb-6 flex w-full cursor-pointer items-center gap-4 rounded-2xl bg-[var(--accent-soft)] p-4 text-left"
              >
                <Mic
                  size={24}
                  className="shrink-0 text-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block">Start a meeting instead</strong>
                  <span className="text-sm">
                    It listens and writes the note for you.
                  </span>
                </span>
              </button>
            )}
            <NoteForm
              projects={projects}
              today={today}
              aiReady={aiReady}
              onSaved={() => onDone(tab, "")}
            />
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
