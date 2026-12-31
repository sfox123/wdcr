"use client";

import { Plus, X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Avatar } from "@/components/avatar";
import { samePerson } from "@/lib/people";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is the child
    <label className="block text-sm font-semibold">
      {label}
      {hint ? (
        <span className="ml-2 font-normal text-[var(--muted)]">{hint}</span>
      ) : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  type = "text",
  rows,
  ...rest
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "date";
  /** Makes it a larger box with this many lines. */
  rows?: number;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  suggestions?: string[];
}) {
  const { suggestions, ...input } = rest;
  const list = useId();
  return (
    <Field label={label} hint={hint}>
      {rows ? (
        <textarea
          {...input}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="field"
        />
      ) : (
        <input
          {...input}
          type={type}
          value={value}
          list={suggestions?.length ? list : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="field"
        />
      )}
      {suggestions?.length ? (
        <datalist id={list}>
          {suggestions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      ) : null}
    </Field>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  empty,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | { value: string; label: string }>;
  /** The words for "nothing chosen". Without it, a choice is needed. */
  empty?: string;
}) {
  const list = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field"
      >
        {empty === undefined ? null : <option value="">{empty}</option>}
        {/* Older records may hold a value that is no longer offered. */}
        {value && !list.some((option) => option.value === value) ? (
          <option value={value}>{value}</option>
        ) : null}
        {list.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** A list where each line is one entry, with a button to add another. */
export function RowsField({
  label,
  hint,
  add,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  add: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <fieldset className="text-sm">
      <legend className="font-semibold">
        {label}
        {hint ? (
          <span className="ml-2 font-normal text-[var(--muted)]">{hint}</span>
        ) : null}
      </legend>
      <div className="mt-1.5 space-y-2">
        {value.map((row, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no other identity
          <div key={index} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-right text-[var(--muted)]">
              {index + 1}
            </span>
            <input
              aria-label={`${label} ${index + 1}`}
              value={row}
              // A row that was just added is ready to type in.
              // biome-ignore lint/a11y/noAutofocus: follows the person's click
              autoFocus={row === "" && index === value.length - 1}
              onChange={(event) =>
                onChange(
                  value.map((old, i) =>
                    i === index ? event.target.value : old,
                  ),
                )
              }
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (row.trim()) onChange([...value, ""]);
              }}
              className="field"
            />
            <button
              type="button"
              aria-label={`Remove ${label} ${index + 1}`}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="icon-button shrink-0"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...value, ""])}
          className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 font-semibold text-[var(--accent)] hover:bg-[var(--sunk)]"
        >
          <Plus size={16} aria-hidden="true" />
          {add}
        </button>
      </div>
    </fieldset>
  );
}

export const filled = (rows: string[]) =>
  rows.map((row) => row.trim()).filter(Boolean);

/** Tick the people who take part. */
export function PeopleField({
  label,
  team,
  value,
  onChange,
}: {
  label: string;
  team: string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  // Someone who left the team list stays visible until they are unticked.
  const people = [
    ...team,
    ...value.filter((name) => !team.some((member) => samePerson(member, name))),
  ];
  return (
    <fieldset className="text-sm">
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {people.map((person) => {
          const chosen = value.some((name) => samePerson(name, person));
          return (
            <label
              key={person}
              className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 focus-within:outline-3 focus-within:outline-[var(--accent)] ${
                chosen
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-semibold"
                  : "border-[var(--line)]"
              }`}
            >
              <input
                type="checkbox"
                checked={chosen}
                onChange={() =>
                  onChange(
                    chosen
                      ? value.filter((name) => !samePerson(name, person))
                      : [...value, person],
                  )
                }
                className="sr-only"
              />
              <Avatar name={person} size={28} />
              {person}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Save and cancel buttons with the message for what went wrong. */
export function FormEnd({
  label,
  saving,
  message,
  onCancel,
  onDelete,
}: {
  label: string;
  saving: boolean;
  message: string;
  onCancel?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div>
      <p
        role="alert"
        className={
          message
            ? "mb-3 rounded-xl bg-[var(--critical-soft)] px-4 py-3 text-sm font-semibold text-[var(--critical)]"
            : ""
        }
      >
        {message}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="button bg-[var(--accent)] text-[var(--on-accent)]"
        >
          {saving ? "Saving…" : label}
        </button>
        {onCancel ? (
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="button bg-[var(--sunk)]"
          >
            Cancel
          </button>
        ) : null}
        {onDelete ? (
          <button
            type="button"
            disabled={saving}
            onClick={onDelete}
            className="button ml-auto text-[var(--critical)]"
          >
            Delete
          </button>
        ) : null}
      </div>
    </div>
  );
}
