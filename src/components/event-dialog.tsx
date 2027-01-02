"use client";

import { ExternalLink } from "lucide-react";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/dialog";
import { askToDelete, notify } from "@/components/feedback";
import { useHubActions } from "@/components/hub-actions";
import { Name, useShortName } from "@/components/names";
import type { HubExport, TeamEvent } from "@/lib/data";
import { formatDay } from "@/lib/dates";
import { canManage, eventKinds, eventSchema } from "@/lib/team-items";
import type { Actor } from "@/lib/work";

const longDay = (day: string) =>
  formatDay(day, { day: "numeric", month: "long", year: "numeric" });

export function EventDialog({
  event,
  day,
  data,
  actor,
  onClose,
}: {
  /** Empty when adding a new one. */
  event?: TeamEvent;
  day: string;
  data: HubExport;
  actor: Actor;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(!event);
  if (editing) {
    return (
      <EventForm
        event={event}
        day={day}
        data={data}
        actor={actor}
        onClose={onClose}
      />
    );
  }
  if (!event) return null;
  const project = data.projects.find((item) => item.id === event.project);
  return (
    <Dialog title={event.title} onClose={onClose}>
      <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-x-4 gap-y-3 text-sm">
        <dt className="text-[var(--muted)]">Type</dt>
        <dd>{event.kind}</dd>
        <dt className="text-[var(--muted)]">Dates</dt>
        <dd>
          {longDay(event.start)}
          {event.end === event.start ? "" : ` to ${longDay(event.end)}`}
        </dd>
        <dt className="text-[var(--muted)]">Place</dt>
        <dd>{event.place || "Not set"}</dd>
        <dt className="text-[var(--muted)]">Project</dt>
        <dd>{project?.name ?? "None"}</dd>
        <dt className="text-[var(--muted)]">Going</dt>
        <dd className="flex flex-wrap gap-2">
          {event.people.length
            ? event.people.map((name) => (
                <span
                  key={name}
                  className="flex items-center gap-2 rounded-full bg-[var(--sunk)] py-1 pl-1 pr-3"
                >
                  <Avatar name={name} size={24} />
                  <Name of={name} />
                </span>
              ))
            : "Not set"}
        </dd>
      </dl>
      {event.notes ? (
        <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-[var(--sunk)] p-4 text-sm leading-6">
          {event.notes}
        </p>
      ) : null}
      {event.link ? (
        <a
          href={event.link}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] underline"
        >
          Event page
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      ) : null}
      <p className="mt-5 text-xs text-[var(--muted)]">
        Added by <Name of={event.by} />
      </p>
      {canManage(event, actor) ? (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="button mt-4 bg-[var(--accent)] text-[var(--on-accent)]"
        >
          Edit
        </button>
      ) : null}
    </Dialog>
  );
}

function EventForm({
  event,
  day,
  data,
  actor,
  onClose,
}: {
  event?: TeamEvent;
  day: string;
  data: HubExport;
  actor: Actor;
  onClose: () => void;
}) {
  const short = useShortName();
  const { saveEvent, removeEvent } = useHubActions();
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();

  const finish = (work: () => Promise<boolean>, done: string) =>
    startSaving(async () => {
      if (await work().catch(() => false)) {
        onClose();
        notify(done);
      } else setMessage("That did not save. Please try again.");
    });

  return (
    <Dialog
      title={event ? "Edit event" : "Add an event"}
      guard="touched"
      onClose={onClose}
    >
      <form
        className="mt-4 grid gap-4 text-sm font-semibold"
        onSubmit={(submit) => {
          submit.preventDefault();
          const form = new FormData(submit.currentTarget);
          const text = (name: string) => String(form.get(name) ?? "");
          const parsed = eventSchema.safeParse({
            id: event?.id,
            title: text("title"),
            kind: text("kind"),
            start: text("start"),
            end: text("end") || text("start"),
            place: text("place"),
            link: text("link"),
            project: text("project"),
            people: form.getAll("people"),
            notes: text("notes"),
            email: text("email"),
          });
          if (!parsed.success) {
            setMessage(
              "Check the dates and link. The end must be on or after the start, within 60 days.",
            );
            return;
          }
          finish(
            () => saveEvent(parsed.data),
            event ? "Event saved." : "Event added.",
          );
        }}
      >
        <label>
          Name
          <input
            name="title"
            required
            minLength={2}
            maxLength={180}
            defaultValue={event?.title}
            className="field mt-1.5"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Type
            <select
              name="kind"
              defaultValue={event?.kind ?? "Conference"}
              className="field mt-1.5"
            >
              {eventKinds.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </label>
          <label>
            Project
            <select
              name="project"
              defaultValue={event?.project ?? ""}
              className="field mt-1.5"
            >
              <option value="">None</option>
              {data.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Starts
            <input
              name="start"
              type="date"
              required
              defaultValue={event?.start ?? day}
              className="field mt-1.5"
            />
          </label>
          <label>
            Ends (if longer than a day)
            <input
              name="end"
              type="date"
              defaultValue={event?.end}
              className="field mt-1.5"
            />
          </label>
          <label>
            Place
            <input
              name="place"
              maxLength={180}
              placeholder="City, or Online"
              defaultValue={event?.place}
              className="field mt-1.5"
            />
          </label>
          <label>
            Link
            <input
              name="link"
              type="url"
              placeholder="https://"
              defaultValue={event?.link}
              className="field mt-1.5"
            />
          </label>
        </div>
        <fieldset>
          <legend>Who is going</legend>
          <div className="mt-2 grid gap-2 font-normal sm:grid-cols-2">
            {data.config.team.members.map((name) => (
              <label key={name} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="people"
                  value={name}
                  defaultChecked={event?.people.includes(name)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                {short(name)}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Notes
          <textarea
            name="notes"
            rows={3}
            maxLength={4000}
            defaultValue={event?.notes}
            className="field mt-1.5"
          />
        </label>
        <label>
          Email the details to
          <select
            name="email"
            defaultValue={event ? "nobody" : "people"}
            className="field mt-1.5"
          >
            <option value="people">The people going</option>
            <option value="everyone">Everyone in the group</option>
            <option value="nobody">Nobody</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="button bg-[var(--accent)] text-[var(--on-accent)]"
          >
            {saving ? "Saving…" : event ? "Save event" : "Add event"}
          </button>
          {event && canManage(event, actor) ? (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (await askToDelete(`“${event.title}”`))
                  finish(
                    () => removeEvent(event.id),
                    `Deleted “${event.title}”.`,
                  );
              }}
              className="button text-[var(--critical)]"
            >
              Delete
            </button>
          ) : null}
        </div>
        <p role="status" className="text-[var(--critical)]">
          {message}
        </p>
      </form>
    </Dialog>
  );
}
