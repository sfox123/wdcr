"use client";

import { ExternalLink, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import {
  FormEnd,
  filled,
  PeopleField,
  RowsField,
  SelectField,
  TextField,
} from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { Name, useShortName } from "@/components/names";
import { useSave } from "@/components/record-forms";
import type { Article, HubExport } from "@/lib/data";
import { relativeDay } from "@/lib/dates";
import { samePerson } from "@/lib/people";
import { articleStages } from "@/lib/records";
import { canManage } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const tints: Record<string, string> = {
  Idea: "var(--sunk)",
  Writing: "var(--tint-peach)",
  "Internal review": "var(--tint-sky)",
  Submitted: "var(--tint-lilac)",
  "In revision": "var(--tint-coral)",
  Accepted: "var(--tint-mint)",
  Published: "var(--pop-soft)",
};
/** The authors have done their part, so a passed deadline is not late. */
const sent = ["Submitted", "Accepted", "Published"];

/** Everything the group is writing. */
export function Journal({
  data,
  today,
  query,
  actor,
  openId,
  onOpen,
}: {
  data: HubExport;
  today: string;
  query: string;
  actor: Actor;
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [stage, setStage] = useState("");
  const [person, setPerson] = useState("");
  const short = useShortName();
  const all = data.articles ?? [];
  const names = new Map(data.projects.map(({ id, name }) => [id, name]));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all
    .filter((article) => {
      const people = [article.lead, ...article.coAuthors, ...article.reviewers];
      const text = [
        article.title,
        article.journal,
        article.notes,
        names.get(article.project),
        ...people,
      ]
        .join(" ")
        .toLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (!stage || article.stage === stage) &&
        (!person || people.some((name) => samePerson(name, person)))
      );
    })
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
  const open = all.find((article) => article.id === openId);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
        <select
          aria-label="Filter by stage"
          value={stage}
          onChange={(event) => setStage(event.target.value)}
          className="field w-auto! text-sm!"
        >
          <option value="">Any stage</option>
          {articleStages.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Filter by person"
          value={person}
          onChange={(event) => setPerson(event.target.value)}
          className="field w-auto! text-sm!"
        >
          <option value="">Everyone’s papers</option>
          {data.config.team.members.map((name) => (
            <option key={name} value={name}>
              {short(name)}
            </option>
          ))}
        </select>
        <p role="status" className="text-sm text-[var(--muted)]">
          {shown.length} of {all.length}
        </p>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="button ml-auto flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <Plus size={18} aria-hidden="true" />
          Add article
        </button>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {shown.map((article) => {
          const late =
            article.deadline &&
            article.deadline < today &&
            !sent.includes(article.stage);
          return (
            <article
              key={article.id}
              className="rounded-3xl bg-[var(--surface)] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span
                    className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
                    style={{ background: tints[article.stage] }}
                  >
                    {article.stage}
                  </span>
                  <h2 className="heading mt-2 break-words text-lg font-semibold leading-snug">
                    {article.title}
                  </h2>
                  <p className="mt-1 text-sm italic">
                    {article.journal || "Journal not set"}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${article.title}`}
                  onClick={() => onOpen(article.id)}
                  className="icon-button shrink-0"
                >
                  <Pencil size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 flex items-center gap-3 text-sm">
                <Avatar name={article.lead} size={36} />
                <p className="min-w-0">
                  <strong>
                    {article.lead ? (
                      <Name of={article.lead} />
                    ) : (
                      "Lead author not set"
                    )}
                  </strong>
                  <span className="block text-[var(--muted)]">
                    {article.coAuthors.length
                      ? `with ${article.coAuthors.map(short).join(", ")}`
                      : "No co-authors yet"}
                  </span>
                </p>
              </div>
              <dl className="mt-4 grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
                <dt className="text-[var(--muted)]">Deadline</dt>
                <dd
                  className={late ? "font-semibold text-[var(--critical)]" : ""}
                >
                  {article.deadline
                    ? `${article.deadline}${sent.includes(article.stage) ? "" : `, ${relativeDay(today, article.deadline)}`}`
                    : "Not set"}
                </dd>
                <dt className="text-[var(--muted)]">Reviewers</dt>
                <dd>
                  {article.reviewers.map(short).join(", ") ||
                    "Nobody asked yet"}
                </dd>
                {article.project ? (
                  <>
                    <dt className="text-[var(--muted)]">Project</dt>
                    <dd>{names.get(article.project) ?? "Deleted project"}</dd>
                  </>
                ) : null}
              </dl>
              {article.link ? (
                <a
                  href={article.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[var(--accent)] underline"
                >
                  Read the draft
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : null}
            </article>
          );
        })}
      </div>
      {shown.length ? null : (
        <p className="py-16 text-center text-[var(--muted)]">
          {all.length
            ? "No paper matches."
            : "No papers yet. Add the first one; only a title is needed."}
        </p>
      )}
      {adding || open ? (
        <ArticleDialog
          key={open?.id ?? "new"}
          article={open}
          data={data}
          actor={actor}
          onClose={() => {
            setAdding(false);
            if (open) onOpen(null);
          }}
        />
      ) : null}
    </section>
  );
}

function ArticleDialog({
  article,
  data,
  actor,
  onClose,
}: {
  article?: Article;
  data: HubExport;
  actor: Actor;
  onClose: () => void;
}) {
  const { saveArticle } = useHubActions();
  const { save, remove, saving, message } = useSave(onClose);
  const [seen] = useState(article?.updatedAt);
  const [form, setForm] = useState({
    title: article?.title ?? "",
    journal: article?.journal ?? "",
    lead: article?.lead ?? "",
    coAuthors: article?.coAuthors ?? [],
    deadline: article?.deadline ?? "",
    stage: article?.stage ?? "Writing",
    link: article?.link ?? "",
    reviewers: article?.reviewers ?? [],
    project: article?.project ?? "",
    notes: article?.notes ?? "",
  });
  const set =
    <K extends keyof typeof form>(key: K) =>
    (value: (typeof form)[K]) =>
      setForm((current) => ({ ...current, [key]: value }));
  const team = data.config.team.members;
  return (
    <Dialog
      title={article ? "Edit article" : "Add an article"}
      wide
      guard="touched"
      onClose={onClose}
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          save(() =>
            saveArticle({
              ...form,
              id: article?.id,
              seen,
              coAuthors: filled(form.coAuthors),
            }),
          );
        }}
      >
        <TextField
          label="Article title"
          required
          value={form.title}
          onChange={set("title")}
          maxLength={300}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Journal"
            value={form.journal}
            onChange={set("journal")}
            maxLength={180}
            suggestions={[
              ...new Set(
                (data.articles ?? [])
                  .map((item) => item.journal)
                  .filter(Boolean),
              ),
            ]}
          />
          <SelectField
            label="Stage"
            value={form.stage}
            onChange={set("stage")}
            options={articleStages}
          />
          <TextField
            label="Lead author"
            value={form.lead}
            onChange={set("lead")}
            maxLength={120}
            suggestions={team}
          />
          <TextField
            label="Deadline"
            type="date"
            value={form.deadline}
            onChange={set("deadline")}
          />
        </div>
        <RowsField
          label="Co-authors"
          hint="in order"
          add="Add a co-author"
          value={form.coAuthors}
          onChange={set("coAuthors")}
          suggestions={team}
        />
        <TextField
          label="Link to the draft"
          hint="OneDrive or SharePoint"
          placeholder="https://"
          value={form.link}
          onChange={set("link")}
          maxLength={2000}
        />
        <div>
          <PeopleField
            label="Ask to review"
            team={team}
            value={form.reviewers}
            onChange={set("reviewers")}
          />
          <p className="mt-2 text-sm text-[var(--muted)]">
            Each person you add gets one email with the link. Make sure they can
            open it.
          </p>
        </div>
        <SelectField
          label="Project"
          value={form.project}
          onChange={set("project")}
          options={data.projects.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
          empty="No project"
        />
        <TextField
          label="Notes"
          rows={3}
          value={form.notes}
          onChange={set("notes")}
          maxLength={4000}
        />
        <FormEnd
          label={article ? "Save article" : "Add article"}
          saving={saving}
          message={message}
          onDelete={
            article && canManage(article, actor)
              ? () => remove("article", article.id, article.title, onClose)
              : undefined
          }
        />
      </form>
    </Dialog>
  );
}
