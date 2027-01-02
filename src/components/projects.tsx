"use client";

import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { useShortName } from "@/components/names";
import { ProjectForm } from "@/components/record-forms";
import { countriesOf, placeOf } from "@/lib/countries";
import type { HubExport } from "@/lib/data";
import {
  listProjects,
  noFilter,
  type ProjectFilter,
  projectPeople,
} from "@/lib/project-list";
import { type Project, projectStatuses } from "@/lib/records";
import type { WorkItem } from "@/lib/work";

const PER_GROUP = 9;

export function Projects({
  data,
  items,
  filter,
  onFilter,
  onOpen,
}: {
  data: HubExport;
  items: WorkItem[];
  filter: ProjectFilter;
  onFilter: (filter: ProjectFilter) => void;
  onOpen: (id: string) => void;
}) {
  const short = useShortName();
  const [adding, setAdding] = useState(false);
  const groups = listProjects(data.projects, filter);
  // A project in two countries is in two groups but counts once.
  const count = new Set(
    groups.flatMap((group) => group.projects.map((project) => project.id)),
  ).size;
  const work = new Map<string, WorkItem[]>();
  for (const item of items) {
    const id = item.project?.id;
    if (id) work.set(id, [...(work.get(id) ?? []), item]);
  }
  const sorted = (values: Array<string | undefined>) =>
    [...new Set(values)]
      .filter((value) => value !== undefined && value !== "")
      .sort() as string[];
  const values = (key: "status" | "category" | "donor") =>
    sorted(data.projects.map((project) => project[key]));
  const selects: Array<{
    key: "status" | "person" | "category" | "subcategory" | "donor" | "country";
    all: string;
    options: string[];
  }> = [
    { key: "status", all: "Any status", options: values("status") },
    { key: "person", all: "Anyone", options: data.config.team.members },
    { key: "category", all: "Any category", options: values("category") },
    {
      key: "subcategory",
      all: "Any subcategory",
      options: sorted(
        data.projects
          .filter(
            (project) =>
              !filter.category || project.category === filter.category,
          )
          .map((project) => project.subcategory),
      ),
    },
    { key: "donor", all: "Any donor", options: values("donor") },
    {
      key: "country",
      all: "Any country",
      options: sorted(data.projects.flatMap(countriesOf)),
    },
  ];
  const filtered = selects.some(({ key }) => filter[key]) || filter.text;

  return (
    <section className="mt-6">
      <div className="rounded-3xl bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-52 flex-1">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search projects"
              placeholder="Name, topic, person, partner, country…"
              value={filter.text}
              onChange={(event) =>
                onFilter({ ...filter, text: event.target.value })
              }
              className="field pl-11!"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            Group by
            <select
              value={filter.group}
              onChange={(event) =>
                onFilter({
                  ...filter,
                  group: event.target.value as ProjectFilter["group"],
                })
              }
              className="field w-auto! text-sm!"
            >
              <option value="status">Status</option>
              <option value="category">Category</option>
              <option value="lead">Lead</option>
              <option value="donor">Donor</option>
              <option value="country">Country</option>
              <option value="none">No groups</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="button flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
          >
            <Plus size={18} aria-hidden="true" />
            New project
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {selects.map(({ key, all, options }) =>
            options.length ? (
              <select
                key={key}
                aria-label={`Filter by ${key}`}
                value={filter[key]}
                onChange={(event) =>
                  onFilter({
                    ...filter,
                    [key]: event.target.value,
                    ...(key === "category" ? { subcategory: "" } : {}),
                  })
                }
                className={`field w-auto! max-w-52 rounded-full! py-2! text-sm! ${filter[key] ? "border-[var(--accent)]! bg-[var(--accent-soft)]! font-semibold!" : ""}`}
              >
                <option value="">{all}</option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {key === "person" ? short(option) : option}
                  </option>
                ))}
              </select>
            ) : null,
          )}
          {filtered ? (
            <button
              type="button"
              onClick={() => onFilter({ ...noFilter, group: filter.group })}
              className="min-h-10 cursor-pointer px-3 text-sm font-semibold text-[var(--accent)]"
            >
              Clear filters
            </button>
          ) : null}
          <p role="status" className="ml-auto text-sm text-[var(--muted)]">
            {filtered ? `${count} of ${data.projects.length}` : count}{" "}
            {(filtered ? data.projects.length : count) === 1
              ? "project"
              : "projects"}
          </p>
        </div>
      </div>

      {count ? (
        groups.map((group) => (
          <Group
            key={`${filter.group}-${group.label}`}
            {...group}
            work={work}
            onOpen={onOpen}
          />
        ))
      ) : (
        <p className="py-16 text-center text-[var(--muted)]">
          {data.projects.length
            ? "No project matches these filters."
            : "No projects yet. Add the first one; only a name is needed."}
        </p>
      )}

      {adding ? (
        <Dialog
          title="New project"
          wide
          guard="touched"
          onClose={() => setAdding(false)}
        >
          <div>
            <ProjectForm
              projects={data.projects}
              team={data.config.team.members}
              partners={(data.partners ?? []).map(
                (partner) => partner.organisation || partner.name,
              )}
              onSaved={(id) => {
                setAdding(false);
                onOpen(id);
              }}
            />
          </div>
        </Dialog>
      ) : null}
    </section>
  );
}

function Group({
  label,
  projects,
  work,
  onOpen,
}: {
  label: string;
  projects: Project[];
  work: Map<string, WorkItem[]>;
  onOpen: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? projects : projects.slice(0, PER_GROUP);
  return (
    <section className="mt-7" aria-label={label || "Projects"}>
      {label ? (
        <h2 className="heading flex items-baseline gap-2 text-lg font-semibold">
          {label}
          <span className="text-sm font-medium text-[var(--muted)]">
            {projects.length}
          </span>
        </h2>
      ) : null}
      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            items={work.get(project.id) ?? []}
            onOpen={() => onOpen(project.id)}
          />
        ))}
      </div>
      {projects.length > PER_GROUP ? (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="mt-3 min-h-11 cursor-pointer px-3 text-sm font-semibold text-[var(--accent)]"
        >
          {all ? "Show fewer" : `Show all ${projects.length}`}
        </button>
      ) : null}
    </section>
  );
}

const statusTint: Record<string, string> = {
  Active: "var(--tint-mint)",
  Planned: "var(--tint-sky)",
  "On hold": "var(--tint-peach)",
  Completed: "var(--tint-lilac)",
};

export function StatusChip({ status }: { status?: string }) {
  return (
    <span
      className="shrink-0 rounded-full px-3 py-1 text-xs font-medium"
      style={{ background: statusTint[status ?? ""] ?? "var(--sunk)" }}
    >
      {status && projectStatuses.includes(status)
        ? status
        : status || "Status not set"}
    </span>
  );
}

function ProjectCard({
  project,
  items,
  onOpen,
}: {
  project: Project;
  items: WorkItem[];
  onOpen: () => void;
}) {
  const people = projectPeople(project);
  const deliverables = items.filter((item) => item.kind === "deliverable");
  const tasks = items.filter((item) => item.kind === "task");
  const done = tasks.filter((item) => item.stage === "done").length;
  const facts = [placeOf(project), project.donor].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={onOpen}
      className="lift flex w-full cursor-pointer flex-col rounded-3xl border-t-[6px] bg-[var(--surface)] p-5 pt-4 text-left"
      style={{ borderColor: statusTint[project.status ?? ""] ?? "var(--line)" }}
    >
      <span className="flex w-full items-start justify-between gap-3">
        <span className="heading min-w-0 break-words text-lg font-semibold leading-snug">
          {project.name}
        </span>
        <StatusChip status={project.status} />
      </span>
      <span className="mt-1.5 line-clamp-2 text-sm leading-6 text-[var(--muted)]">
        {project.description || "Description not set"}
      </span>
      {facts || project.category ? (
        <span className="mt-2 text-sm">
          {[project.category, project.subcategory, facts]
            .filter(Boolean)
            .join(" · ")}
        </span>
      ) : null}
      <span className="mt-auto flex w-full items-center gap-3 pt-4 text-sm">
        <span className="flex -space-x-2">
          {people.slice(0, 5).map((name) => (
            <span
              key={name}
              title={name}
              className="rounded-full ring-2 ring-[var(--surface)]"
            >
              <Avatar name={name} size={28} />
            </span>
          ))}
        </span>
        {people.length ? (
          people.length > 5 ? (
            <span className="text-[var(--muted)]">+{people.length - 5}</span>
          ) : null
        ) : (
          <span className="text-[var(--muted)]">Team not set</span>
        )}
        <span className="ml-auto text-right text-[var(--muted)]">
          {deliverables.length}{" "}
          {deliverables.length === 1 ? "deliverable" : "deliverables"}
          {tasks.length ? ` · ${done}/${tasks.length} tasks done` : ""}
        </span>
      </span>
    </button>
  );
}
