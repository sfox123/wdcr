"use client";

import { ExternalLink, Mail, Pencil, Phone, Plus } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import {
  FormEnd,
  PickField,
  SelectField,
  TextField,
} from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { useSave } from "@/components/record-forms";
import { countryNames } from "@/lib/countries";
import type { HubExport, Partner } from "@/lib/data";
import { canManage } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

/** People and organisations the group works with, by country. */
export function Partners({
  data,
  query,
  actor,
  onOpenProject,
}: {
  data: HubExport;
  query: string;
  actor: Actor;
  onOpenProject: (id: string) => void;
}) {
  const [country, setCountry] = useState("");
  const [editing, setEditing] = useState<Partial<Partner> | null>(null);
  const all = data.partners ?? [];
  const names = new Map(data.projects.map(({ id, name }) => [id, name]));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all
    .filter((partner) => {
      const text = [
        partner.name,
        partner.organisation,
        partner.department,
        partner.role,
        partner.country,
        partner.notes,
        ...partner.projects.map((id) => names.get(id) ?? ""),
      ]
        .join(" ")
        .toLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (!country || partner.country === country)
      );
    })
    .sort(
      (a, b) =>
        (a.organisation || a.name).localeCompare(b.organisation || b.name) ||
        a.name.localeCompare(b.name),
    );
  const countries = [
    ...new Set(all.map((partner) => partner.country).filter(Boolean)),
  ].sort();
  const known = new Set(
    all.flatMap((partner) => [
      partner.organisation.toLowerCase(),
      partner.name.toLowerCase(),
    ]),
  );
  /** Named on a project, but without contact details here. */
  const missing = new Map<string, string[]>();
  for (const project of data.projects)
    for (const name of project.partners ?? [])
      if (!known.has(name.toLowerCase()))
        missing.set(name, [...(missing.get(name) ?? []), project.id]);

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
        <select
          aria-label="Filter by country"
          value={country}
          onChange={(event) => setCountry(event.target.value)}
          className="field w-auto! text-sm!"
        >
          <option value="">Any country</option>
          {countries.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <p role="status" className="text-sm text-[var(--muted)]">
          {shown.length} of {all.length}
        </p>
        <button
          type="button"
          onClick={() => setEditing({})}
          className="button ml-auto flex items-center gap-2 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          <Plus size={18} aria-hidden="true" />
          Add partner
        </button>
      </div>
      {missing.size ? (
        <div className="mt-4 rounded-3xl bg-[var(--soon-soft)] p-5 text-sm text-[var(--soon)]">
          <p className="font-semibold">
            Named on projects, but without details here. Click one to add it.
          </p>
          <ul className="mt-3 flex max-h-36 flex-wrap gap-2 overflow-y-auto">
            {[...missing].map(([name, projects]) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => setEditing({ organisation: name, projects })}
                  className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 font-semibold text-[var(--text)]"
                >
                  <Plus size={14} aria-hidden="true" />
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((partner) => {
          const title = partner.name || partner.organisation;
          return (
            <article
              key={partner.id}
              className="min-w-0 rounded-3xl bg-[var(--surface)] p-5 text-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="heading break-words text-lg font-semibold leading-snug">
                    {title}
                  </h2>
                  <p className="mt-1 break-words text-[var(--muted)]">
                    {[
                      partner.role,
                      partner.department,
                      partner.name ? partner.organisation : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Edit ${title}`}
                  onClick={() => setEditing(partner)}
                  className="icon-button shrink-0"
                >
                  <Pencil size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="mt-3">
                <span className="rounded-full bg-[var(--tint-sky)] px-3 py-1 text-xs font-semibold">
                  {partner.country || "Country not set"}
                </span>
              </p>
              <div className="mt-3 grid gap-1 font-semibold text-[var(--accent)]">
                {partner.email ? (
                  <a
                    href={`mailto:${partner.email}`}
                    className="flex min-h-8 items-center gap-2 break-all"
                  >
                    <Mail size={15} className="shrink-0" aria-hidden="true" />
                    {partner.email}
                  </a>
                ) : null}
                {partner.phone ? (
                  <a
                    href={`tel:${partner.phone.replace(/[^\d+]/g, "")}`}
                    className="flex min-h-8 items-center gap-2"
                  >
                    <Phone size={15} className="shrink-0" aria-hidden="true" />
                    {partner.phone}
                  </a>
                ) : null}
                {partner.link ? (
                  <a
                    href={partner.link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-8 items-center gap-2"
                  >
                    <ExternalLink
                      size={15}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    Website
                  </a>
                ) : null}
              </div>
              {partner.projects.length ? (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {partner.projects.map((id) =>
                    names.has(id) ? (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => onOpenProject(id)}
                          className="min-h-9 cursor-pointer rounded-2xl bg-[var(--sunk)] px-3 text-left hover:underline"
                        >
                          {names.get(id)}
                        </button>
                      </li>
                    ) : null,
                  )}
                </ul>
              ) : null}
              {partner.notes ? (
                <p className="mt-3 whitespace-pre-wrap break-words text-[var(--muted)]">
                  {partner.notes}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
      {shown.length ? null : (
        <p className="py-16 text-center text-[var(--muted)]">
          {all.length ? "No partner matches." : "No partner details yet."}
        </p>
      )}
      {editing ? (
        <PartnerDialog
          partner={editing}
          data={data}
          actor={actor}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  );
}

function PartnerDialog({
  partner,
  data,
  actor,
  onClose,
}: {
  /** Without an id it is a new one, perhaps with some fields filled in. */
  partner: Partial<Partner>;
  data: HubExport;
  actor: Actor;
  onClose: () => void;
}) {
  const { savePartner } = useHubActions();
  const { save, remove, saving, message, setMessage } = useSave(onClose);
  const { id, updatedAt: seen } = partner;
  const [form, setForm] = useState({
    name: partner.name ?? "",
    organisation: partner.organisation ?? "",
    department: partner.department ?? "",
    role: partner.role ?? "",
    country: partner.country ?? "",
    email: partner.email ?? "",
    phone: partner.phone ?? "",
    link: partner.link ?? "",
    projects: partner.projects ?? [],
    notes: partner.notes ?? "",
  });
  const set =
    <K extends keyof typeof form>(key: K) =>
    (value: (typeof form)[K]) =>
      setForm((current) => ({ ...current, [key]: value }));
  return (
    <Dialog
      title={id ? "Edit partner" : "Add a partner"}
      wide
      guard="touched"
      onClose={onClose}
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!form.name.trim() && !form.organisation.trim())
            setMessage("Add a person or an organisation.");
          else save(() => savePartner({ ...form, id, seen }));
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Organisation"
            value={form.organisation}
            onChange={set("organisation")}
            maxLength={180}
            suggestions={[
              ...new Set(
                (data.partners ?? [])
                  .map((item) => item.organisation)
                  .filter(Boolean),
              ),
            ]}
          />
          <TextField
            label="Department"
            value={form.department}
            onChange={set("department")}
            maxLength={180}
          />
          <TextField
            label="Contact person"
            value={form.name}
            onChange={set("name")}
            maxLength={120}
          />
          <TextField
            label="Their role"
            value={form.role}
            onChange={set("role")}
            maxLength={120}
          />
          <SelectField
            label="Country"
            value={form.country}
            onChange={set("country")}
            options={countryNames}
            empty="Not set"
          />
          <TextField
            label="Email"
            value={form.email}
            onChange={set("email")}
            maxLength={200}
          />
          <TextField
            label="Phone"
            value={form.phone}
            onChange={set("phone")}
            maxLength={60}
          />
          <TextField
            label="Website"
            placeholder="https://"
            value={form.link}
            onChange={set("link")}
            maxLength={2000}
          />
        </div>
        <PickField
          label="Projects"
          add="Add a project"
          value={form.projects}
          onChange={set("projects")}
          options={data.projects.map(({ id: value, name }) => ({
            value,
            label: name,
          }))}
        />
        <TextField
          label="Notes"
          rows={3}
          value={form.notes}
          onChange={set("notes")}
          maxLength={4000}
        />
        <FormEnd
          label={id ? "Save partner" : "Add partner"}
          saving={saving}
          message={message}
          onDelete={
            id && canManage({ byEmail: partner.byEmail ?? "" }, actor)
              ? () =>
                  remove("partner", id, form.name || form.organisation, onClose)
              : undefined
          }
        />
      </form>
    </Dialog>
  );
}
