"use client";

import { useState, useTransition } from "react";
import { askToDelete, notify } from "@/components/feedback";
import {
  ChoiceField,
  FormEnd,
  filled,
  PeopleField,
  PickField,
  RowsField,
  Section,
  SelectField,
  TextField,
} from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { countryNames } from "@/lib/countries";
import { ownerOf } from "@/lib/people";
import {
  type Deliverable,
  deliverableTypes,
  type Project,
  projectStatuses,
  type RecordKind,
  recordErrors,
  reportingCycles,
  type Saved,
  type Task,
} from "@/lib/records";
import { categories, topics } from "@/lib/topics";

/** Runs a save, keeps the form open if it fails, and says why. */
export function useSave(onSaved: (id: string) => void) {
  const { removeRecord } = useHubActions();
  const [message, setMessage] = useState("");
  const [saving, start] = useTransition();
  const save = (work: () => Promise<Saved>, then = onSaved, done = "Saved.") =>
    start(async () => {
      setMessage("");
      const saved = await work().catch(
        (): Saved => ({ ok: false, error: "failed" }),
      );
      if (saved.ok) {
        then(saved.id);
        notify(done);
      } else setMessage(recordErrors[saved.error]);
    });
  const remove = async (
    kind: RecordKind,
    id: string,
    name: string,
    then: () => void,
  ) => {
    if (await askToDelete(`“${name}”`))
      save(() => removeRecord({ kind, id }), then, `Deleted “${name}”.`);
  };
  return { save, remove, saving, message, setMessage };
}

const OUTSIDE = "outside…";

const unique = (values: Array<string | undefined>) =>
  [
    ...new Set(values.filter((value): value is string => Boolean(value))),
  ].sort();

export function ProjectForm({
  project,
  projects,
  team,
  partners,
  onSaved,
  onCancel,
  onDeleted,
}: {
  project?: Project;
  /** Used to suggest donors and places already in use. */
  projects: Project[];
  team: string[];
  /** Organisations in the partner list. */
  partners: string[];
  onSaved: (id: string) => void;
  onCancel?: () => void;
  onDeleted?: () => void;
}) {
  const { saveProject } = useHubActions();
  const { save, remove, saving, message } = useSave(onSaved);
  const [seen] = useState(project?.updatedAt);
  const [form, setForm] = useState({
    name: project?.name ?? "",
    description: project?.description ?? "",
    status: project ? (project.status ?? "") : "Active",
    category: project?.category ?? "",
    subcategory: project?.subcategory ?? "",
    lead: project?.lead ?? "",
    leadOutside: project?.leadOutside ?? false,
    coLead: project?.coLead ?? "",
    members: project?.members ?? [],
    start: project?.start ?? "",
    end: project?.end ?? "",
    donor: project?.donor ?? "",
    budget: project?.budget ?? "",
    countries: project?.countries ?? [],
    location: project?.location ?? "",
    partners: project?.partners ?? [],
    consultants: project?.consultants ?? [],
    outputs: project?.outputs ?? [],
    impact: project?.impact ?? "",
    impactProgress: project?.impactProgress ?? null,
    reporting: project?.reporting ?? "",
    nextReport: project?.nextReport ?? "",
    deliverables: [] as string[],
  });
  const set =
    <K extends keyof typeof form>(key: K) =>
    (value: (typeof form)[K]) =>
      setForm((current) => ({ ...current, [key]: value }));

  const chosenTopics = topics[form.category];

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        save(() =>
          saveProject({
            ...form,
            id: project?.id,
            seen,
            lead: form.lead.trim(),
            // An outside lead needs a name to mean anything.
            leadOutside: form.leadOutside && form.lead.trim() !== "",
            partners: filled(form.partners),
            consultants: filled(form.consultants),
            outputs: filled(form.outputs),
            deliverables: filled(form.deliverables),
          }),
        );
      }}
    >
      {project ? null : (
        <p className="text-sm text-[var(--muted)]">
          Only the name is needed. Everything else can be added later.
        </p>
      )}
      <Section title="The project" tint="var(--tint-mint)">
        <TextField
          label="Project name"
          required
          value={form.name}
          onChange={set("name")}
          maxLength={120}
        />
        <TextField
          label="Description"
          rows={3}
          value={form.description}
          onChange={set("description")}
          maxLength={4000}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <ChoiceField
            label="Category"
            value={form.category}
            onChange={(category) => {
              set("category")(category);
              set("subcategory")("");
            }}
            options={categories}
            maxLength={80}
          />
          <ChoiceField
            // A new category brings its own list, so start afresh.
            key={chosenTopics ? form.category : "other"}
            label="Subcategory"
            value={form.subcategory}
            onChange={set("subcategory")}
            options={chosenTopics ?? []}
            maxLength={80}
          />
          <SelectField
            label="Status"
            value={form.status}
            onChange={set("status")}
            options={projectStatuses.map((value) => ({
              value,
              label: value === "Planned" ? "Planned (concept)" : value,
            }))}
            empty="Not set"
          />
        </div>
      </Section>

      <Section title="People" tint="var(--tint-sky)">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <SelectField
              label="Project lead"
              people
              value={form.leadOutside ? OUTSIDE : form.lead}
              onChange={(lead) =>
                setForm((current) => ({
                  ...current,
                  leadOutside: lead === OUTSIDE,
                  lead: lead === OUTSIDE ? "" : lead,
                }))
              }
              options={[
                ...team,
                { value: OUTSIDE, label: "Someone outside the team…" },
              ]}
              empty="Not set"
            />
            {form.leadOutside ? (
              <input
                aria-label="Name of the outside lead"
                placeholder="Their name and organisation"
                value={form.lead}
                maxLength={120}
                onChange={(event) => set("lead")(event.target.value)}
                className="field"
              />
            ) : null}
          </div>
          <SelectField
            label="Co-lead"
            people
            value={form.coLead}
            onChange={set("coLead")}
            options={team}
            empty="Not set"
          />
        </div>
        <p className="-mt-2 text-sm text-[var(--muted)]">
          {form.leadOutside
            ? "An outside lead does not use the hub, so the co-lead approves finished work."
            : "The lead approves finished work."}
        </p>
        <PeopleField
          label="Team members"
          team={team}
          value={form.members}
          onChange={set("members")}
        />
      </Section>

      <Section title="Where" tint="var(--tint-peach)">
        <div className="grid gap-5 sm:grid-cols-2">
          <PickField
            label="Countries"
            add="Add a country"
            value={form.countries}
            onChange={set("countries")}
            options={countryNames.map((name) => ({ value: name, label: name }))}
          />
          <TextField
            label="Place"
            placeholder="For example, Anuradhapura"
            value={form.location}
            onChange={set("location")}
            maxLength={180}
            suggestions={unique(projects.map((item) => item.location))}
          />
        </div>
      </Section>

      {project ? null : (
        <Section title="Deliverables" tint="var(--tint-lilac)">
          <RowsField
            label="Deliverables"
            hint="titles are enough for now"
            add="Add a deliverable"
            value={form.deliverables}
            onChange={set("deliverables")}
          />
        </Section>
      )}

      <Section title="Dates and money" tint="var(--pop-soft)">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Start date"
            type="date"
            value={form.start}
            onChange={set("start")}
          />
          <TextField
            label="End date"
            type="date"
            value={form.end}
            onChange={set("end")}
          />
          <TextField
            label="Donor"
            value={form.donor}
            onChange={set("donor")}
            maxLength={180}
            suggestions={unique(projects.map((item) => item.donor))}
          />
          <TextField
            label="Budget"
            hint="with the currency"
            placeholder="USD 100,000"
            value={form.budget}
            onChange={set("budget")}
            maxLength={80}
          />
          <SelectField
            label="Reporting"
            value={form.reporting}
            onChange={set("reporting")}
            options={reportingCycles}
            empty="Not set"
          />
          <TextField
            label="Next report due"
            type="date"
            value={form.nextReport}
            onChange={set("nextReport")}
          />
        </div>
      </Section>

      <Section title="Partners and results" tint="var(--tint-pink)">
        <div className="grid gap-5 sm:grid-cols-2">
          <RowsField
            label="Partners"
            add="Add a partner"
            value={form.partners}
            onChange={set("partners")}
            suggestions={unique([
              ...partners,
              ...projects.flatMap((item) => item.partners ?? []),
            ])}
          />
          <RowsField
            label="Consultants"
            add="Add a consultant"
            value={form.consultants}
            onChange={set("consultants")}
          />
        </div>
        <RowsField
          label="Outputs"
          add="Add an output"
          value={form.outputs}
          onChange={set("outputs")}
        />
        <TextField
          label="Impact"
          rows={3}
          value={form.impact}
          onChange={set("impact")}
          maxLength={4000}
        />
        <label className="block text-sm font-semibold sm:max-w-60">
          Impact reached so far, in %
          <input
            type="number"
            min={0}
            max={100}
            placeholder="Not set"
            value={form.impactProgress ?? ""}
            onChange={(event) =>
              set("impactProgress")(
                event.target.value === ""
                  ? null
                  : Math.round(Number(event.target.value)),
              )
            }
            className="field mt-1.5"
          />
        </label>
      </Section>
      <FormEnd
        label={project ? "Save project" : "Create project"}
        saving={saving}
        message={message}
        onCancel={onCancel}
        onDelete={
          project && onDeleted
            ? () => remove("project", project.id, project.name, onDeleted)
            : undefined
        }
      />
    </form>
  );
}

export function DeliverableForm({
  deliverable,
  projectId = "",
  projects,
  team,
  onSaved,
  onCancel,
  onDeleted,
}: {
  deliverable?: Deliverable;
  projectId?: string;
  /** Given when the project still has to be chosen. */
  projects?: Project[];
  team: string[];
  onSaved: (id: string, projectId: string) => void;
  onCancel?: () => void;
  onDeleted?: () => void;
}) {
  const { saveDeliverable } = useHubActions();
  const [form, setForm] = useState({
    project: deliverable?.project ?? projectId,
    title: deliverable?.title ?? "",
    type: deliverable?.type ?? "",
    owner: ownerOf(deliverable?.owner),
    due: deliverable?.due ?? "",
    budget: deliverable?.budget ?? "",
  });
  const [seen] = useState(deliverable?.updatedAt);
  const { save, remove, saving, message, setMessage } = useSave((id) =>
    onSaved(id, form.project),
  );
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.project) setMessage("Choose the project first.");
        else
          save(() => saveDeliverable({ ...form, id: deliverable?.id, seen }));
      }}
    >
      <TextField
        label="Deliverable"
        required
        value={form.title}
        onChange={set("title")}
        maxLength={180}
      />
      {projects && !deliverable ? (
        <SelectField
          label="Project"
          value={form.project}
          onChange={set("project")}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
          empty="Choose a project"
        />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Owner"
          people
          value={form.owner}
          onChange={set("owner")}
          options={team}
          empty="Not set"
        />
        <SelectField
          label="Type"
          value={form.type}
          onChange={set("type")}
          options={deliverableTypes}
          empty="Not set"
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due}
          onChange={set("due")}
        />
        <TextField
          label="Budget"
          placeholder="USD 100,000"
          value={form.budget}
          onChange={set("budget")}
          maxLength={80}
        />
      </div>
      <FormEnd
        label={deliverable ? "Save deliverable" : "Add deliverable"}
        saving={saving}
        message={message}
        onCancel={onCancel}
        onDelete={
          deliverable && onDeleted
            ? () =>
                remove(
                  "deliverable",
                  deliverable.id,
                  deliverable.title,
                  onDeleted,
                )
            : undefined
        }
      />
    </form>
  );
}

export function TaskForm({
  task,
  initial,
  projects,
  deliverables,
  team,
  onSaved,
  onCancel,
  onDeleted,
}: {
  task?: Task;
  initial?: { title?: string; project?: string; deliverable?: string };
  projects: Project[];
  deliverables: Deliverable[];
  team: string[];
  onSaved: (id: string) => void;
  onCancel?: () => void;
  onDeleted?: () => void;
}) {
  const { saveTask } = useHubActions();
  const { save, remove, saving, message } = useSave(onSaved);
  const [seen] = useState(task?.updatedAt);
  const [form, setForm] = useState({
    title: task?.title ?? initial?.title ?? "",
    project: task?.project ?? initial?.project ?? "",
    deliverable: task?.deliverable ?? initial?.deliverable ?? "",
    owner: ownerOf(task?.owner),
    helpers: task?.helpers ?? [],
    due: task?.due ?? "",
  });
  const set = (change: Partial<typeof form>) =>
    setForm((current) => ({ ...current, ...change }));
  const choices = deliverables.filter((item) => item.project === form.project);
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save(() => saveTask({ ...form, id: task?.id, seen }));
      }}
    >
      <TextField
        label="Task"
        required
        value={form.title}
        onChange={(title) => set({ title })}
        maxLength={180}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Project"
          value={form.project}
          onChange={(project) => set({ project, deliverable: "" })}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
          empty="No project"
        />
        <SelectField
          label="Deliverable"
          value={form.deliverable}
          onChange={(deliverable) => set({ deliverable })}
          options={choices.map(({ id, title }) => ({
            value: id,
            label: title,
          }))}
          empty={form.project ? "Not linked" : "Choose a project first"}
        />
        <SelectField
          label="Owner"
          people
          value={form.owner}
          onChange={(owner) => set({ owner })}
          options={team}
          empty="Nobody yet"
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due}
          onChange={(due) => set({ due })}
        />
      </div>
      <PeopleField
        label="Also working on it"
        team={team.filter((name) => name !== form.owner)}
        value={form.helpers.filter((name) => name !== form.owner)}
        onChange={(helpers) => set({ helpers })}
      />
      <FormEnd
        label={task ? "Save task" : "Add task"}
        saving={saving}
        message={message}
        onCancel={onCancel}
        onDelete={
          task && onDeleted
            ? () => remove("task", task.id, task.title, onDeleted)
            : undefined
        }
      />
    </form>
  );
}
