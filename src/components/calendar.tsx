"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { EventDialog } from "@/components/event-dialog";
import {
  type CalendarEvent,
  calendarEvents,
  type EventType,
  eventTypes,
} from "@/lib/calendar";
import type { HubExport } from "@/lib/data";
import {
  addDays,
  addMonths,
  formatDay,
  monthDays,
  relativeDay,
  weekDays,
} from "@/lib/dates";
import type { Actor, WorkItem } from "@/lib/work";

type Mode = "day" | "week" | "month";
const modes: Array<{ id: Mode; label: string }> = [
  { id: "day", label: "Daily" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
];
const CELL_LIMIT = 3;
const tintOf = (type: EventType) =>
  eventTypes.find((item) => item.id === type)?.tint;
const longDay = (day: string) =>
  formatDay(day, { weekday: "long", day: "numeric", month: "long" });

export function Calendar({
  data,
  items,
  today,
  query,
  actor,
  onOpen,
}: {
  data: HubExport;
  items: WorkItem[];
  today: string;
  query: string;
  actor: Actor;
  onOpen: (
    view: Exclude<CalendarEvent["target"], "event">,
    key?: string,
  ) => void;
}) {
  const [mode, setMode] = useState<Mode>("month");
  const [day, setDay] = useState(today);
  const [hidden, setHidden] = useState<EventType[]>([]);
  /** An event id, or "new". */
  const [editing, setEditing] = useState<string | null>(null);

  const events = calendarEvents(data, items).filter(
    (event) =>
      !hidden.includes(event.type) &&
      `${event.title} ${event.person}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const on = (date: string) => events.filter((event) => event.day === date);
  const next = events.find((event) => event.day >= today && !event.done);
  const open = (event: CalendarEvent) =>
    event.target === "event"
      ? setEditing(event.id)
      : onOpen(event.target, event.target === "board" ? event.id : undefined);
  const editingEvent = data.events?.find((event) => event.id === editing);
  const step = (by: number) =>
    setDay(
      mode === "month"
        ? addMonths(day, by)
        : addDays(day, mode === "week" ? by * 7 : by),
    );

  const week = weekDays(day);
  const title =
    mode === "month"
      ? formatDay(day, { month: "long", year: "numeric" })
      : mode === "day"
        ? formatDay(day, { day: "numeric", month: "long", year: "numeric" })
        : `${formatDay(week[0], { day: "numeric", month: "short" })} – ${formatDay(week[6], { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="mt-6 grid gap-4 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="order-last grid content-start gap-4 md:grid-cols-3 xl:order-none xl:grid-cols-1">
        <MiniMonth
          day={day}
          today={today}
          busy={new Set(events.map((event) => event.day))}
          onPick={(date) => {
            setDay(date);
            if (mode === "month" && !date.startsWith(day.slice(0, 7))) return;
            if (mode === "month") setMode("day");
          }}
          onMonth={(by) => setDay(addMonths(day, by))}
        />
        <section className="rounded-3xl bg-[var(--field)] p-5 text-white">
          <h2 className="text-sm">Next up</h2>
          {next ? (
            <button
              type="button"
              onClick={() => open(next)}
              className="mt-1 block w-full cursor-pointer text-left"
            >
              <span className="heading block text-lg font-semibold">
                {next.title}
              </span>
              <span className="mt-1 block text-sm">
                {next.detail} · {relativeDay(today, next.day)}
              </span>
              {next.person ? (
                <span className="mt-4 flex items-center gap-2 text-sm">
                  <Avatar name={next.person} size={30} />
                  {next.person}
                </span>
              ) : null}
            </button>
          ) : (
            <p className="mt-2 text-sm">Nothing dated from today on.</p>
          )}
        </section>
        <fieldset className="rounded-3xl bg-[var(--surface)] p-5">
          <legend className="float-left mb-3 w-full font-semibold">
            Show on calendar
          </legend>
          <div className="clear-both space-y-3">
            {eventTypes.map((type) => (
              <label
                key={type.id}
                className="flex cursor-pointer items-center gap-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={!hidden.includes(type.id)}
                  onChange={() =>
                    setHidden((current) =>
                      current.includes(type.id)
                        ? current.filter((id) => id !== type.id)
                        : [...current, type.id],
                    )
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-md"
                  style={{ background: type.tint }}
                />
                {type.label}
              </label>
            ))}
          </div>
        </fieldset>
      </aside>

      <section className="min-w-0">
        <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-[var(--surface)] p-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Earlier"
              onClick={() => step(-1)}
              className="icon-button"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <h2
              aria-live="polite"
              className="heading text-lg font-semibold sm:text-xl"
            >
              {title}
            </h2>
            <button
              type="button"
              aria-label="Later"
              onClick={() => step(1)}
              className="icon-button"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setDay(today)}
            className="cursor-pointer rounded-full bg-[var(--sunk)] px-4 py-2 text-sm font-semibold"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--on-accent)]"
          >
            <Plus size={16} aria-hidden="true" />
            Add event
          </button>
          <div className="flex rounded-full bg-[var(--sunk)] p-1 sm:ml-auto">
            {modes.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={mode === option.id}
                onClick={() => setMode(option.id)}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium ${mode === option.id ? "bg-[var(--surface)] shadow-sm" : "text-[var(--muted)]"}`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "month" ? (
          <div className="mt-4 rounded-3xl bg-[var(--surface)] p-2 sm:p-4">
            <div
              aria-hidden="true"
              className="grid grid-cols-7 pb-2 text-center text-xs text-[var(--muted)]"
            >
              {week.map((date) => (
                <span key={date}>{formatDay(date, { weekday: "short" })}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {monthDays(day).map((date) => {
                const list = on(date);
                const extra = list.length - CELL_LIMIT;
                return (
                  <div
                    key={date}
                    className={`min-h-16 min-w-0 rounded-2xl p-1 md:min-h-28 md:p-1.5 ${date === today ? "bg-[var(--accent-soft)]" : "bg-[var(--sunk)]"} ${date.startsWith(day.slice(0, 7)) ? "" : "opacity-60"}`}
                  >
                    <button
                      type="button"
                      aria-label={`${longDay(date)}, ${list.length} ${list.length === 1 ? "item" : "items"}`}
                      onClick={() => {
                        setDay(date);
                        setMode("day");
                      }}
                      className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full text-sm font-semibold ${date === today ? "bg-[var(--accent)] text-[var(--on-accent)]" : ""}`}
                    >
                      {Number(date.slice(8))}
                    </button>
                    <div
                      aria-hidden="true"
                      className="mt-1 flex flex-wrap gap-1 md:hidden"
                    >
                      {list.slice(0, 4).map((event) => (
                        <span
                          key={event.id}
                          className="h-2.5 w-2.5 rounded-full border border-black/20"
                          style={{ background: tintOf(event.type) }}
                        />
                      ))}
                    </div>
                    <div className="mt-1 hidden space-y-1 md:block">
                      {list.slice(0, CELL_LIMIT).map((event) => (
                        <button
                          key={event.id}
                          type="button"
                          title={`${event.title} · ${event.detail}`}
                          onClick={() => open(event)}
                          className={`block w-full cursor-pointer truncate rounded-lg px-2 py-1 text-left text-xs font-medium ${event.done ? "line-through opacity-70" : ""}`}
                          style={{ background: tintOf(event.type) }}
                        >
                          {event.title}
                        </button>
                      ))}
                      {extra > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDay(date);
                            setMode("day");
                          }}
                          className="cursor-pointer px-2 text-xs font-semibold"
                        >
                          {extra} more
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className={`mt-4 grid gap-3 rounded-3xl bg-[var(--surface)] p-3 sm:p-4 ${mode === "week" ? "lg:grid-cols-7 lg:gap-2" : ""}`}
          >
            {(mode === "week" ? week : [day]).map((date) => (
              <section
                key={date}
                aria-label={longDay(date)}
                className={`min-w-0 ${mode === "week" ? "lg:min-h-96" : "min-h-72"}`}
              >
                <h3
                  className={`flex items-baseline gap-3 rounded-2xl px-4 py-3 ${mode === "week" ? "lg:flex-col lg:items-center lg:gap-0" : ""} ${date === today ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--sunk)]"}`}
                >
                  <span className="text-xs">
                    {formatDay(date, {
                      weekday: mode === "week" ? "short" : "long",
                    })}
                  </span>
                  <span className="heading text-2xl font-semibold">
                    {Number(date.slice(8))}
                  </span>
                </h3>
                <div className="mt-2 space-y-2">
                  {on(date).map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => open(event)}
                      className="lift block w-full cursor-pointer rounded-2xl p-3 text-left"
                      style={{ background: tintOf(event.type) }}
                    >
                      <span
                        className={`block break-words text-sm font-semibold ${event.done ? "line-through" : ""}`}
                      >
                        {event.title}
                      </span>
                      <span className="mt-1 block text-xs">{event.detail}</span>
                      {event.person ? (
                        <span className="mt-3 flex items-center gap-2 text-xs">
                          <Avatar name={event.person} size={24} />
                          <span className="min-w-0 truncate">
                            {event.person}
                          </span>
                        </span>
                      ) : null}
                    </button>
                  ))}
                  {mode === "day" && !on(date).length ? (
                    <p className="py-12 text-center text-sm text-[var(--muted)]">
                      Nothing on this day.
                    </p>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
      {editing === "new" || editingEvent ? (
        <EventDialog
          event={editingEvent}
          day={day}
          data={data}
          actor={actor}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function MiniMonth({
  day,
  today,
  busy,
  onPick,
  onMonth,
}: {
  day: string;
  today: string;
  busy: Set<string>;
  onPick: (day: string) => void;
  onMonth: (by: number) => void;
}) {
  return (
    <section
      aria-label="Pick a day"
      className="hidden rounded-3xl bg-[var(--surface)] p-5 md:block"
    >
      <div className="flex items-center justify-between">
        <h2 className="heading font-semibold">
          {formatDay(day, { month: "long", year: "numeric" })}
        </h2>
        <div className="flex">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => onMonth(-1)}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => onMonth(1)}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 justify-items-center gap-y-1 text-xs">
        {weekDays(day).map((date) => (
          <span
            key={date}
            aria-hidden="true"
            className="pb-1 text-[var(--muted)]"
          >
            {formatDay(date, { weekday: "narrow" })}
          </span>
        ))}
        {monthDays(day).map((date) => (
          <button
            key={date}
            type="button"
            aria-label={longDay(date)}
            aria-current={date === today ? "date" : undefined}
            aria-pressed={date === day}
            onClick={() => onPick(date)}
            className={`relative grid h-8 w-8 cursor-pointer place-items-center rounded-full ${
              date === day
                ? "bg-[var(--accent)] font-semibold text-[var(--on-accent)]"
                : date === today
                  ? "bg-[var(--accent-soft)] font-semibold"
                  : date.startsWith(day.slice(0, 7))
                    ? ""
                    : "text-[var(--muted)] opacity-70"
            }`}
          >
            {Number(date.slice(8))}
            {busy.has(date) && date !== day ? (
              <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent)]" />
            ) : null}
          </button>
        ))}
      </div>
    </section>
  );
}
