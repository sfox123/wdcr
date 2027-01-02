"use client";

import {
  BriefcaseBusiness,
  FilePen,
  type MapPin,
  Mic,
  Pencil,
  SquareKanban,
} from "lucide-react";
import { useState } from "react";
import { AboutGroup, groupIntro } from "@/components/about-group";
import { Avatar } from "@/components/avatar";
import type { View } from "@/components/dashboard";
import { Dialog } from "@/components/dialog";
import { FormEnd, TextField } from "@/components/form-fields";
import { useHubActions } from "@/components/hub-actions";
import { Name } from "@/components/names";
import { useSave } from "@/components/record-forms";
import { countriesOf, MAP, mapPoint } from "@/lib/countries";
import type { HubExport } from "@/lib/data";

const steps: Array<{
  view: View;
  title: string;
  line: string;
  icon: typeof MapPin;
  tint: string;
}> = [
  {
    view: "projects",
    title: "Find or add a project",
    line: "Search by topic, country, person or partner. Everything about it is inside.",
    icon: BriefcaseBusiness,
    tint: "var(--tint-mint)",
  },
  {
    view: "board",
    title: "Move your tasks",
    line: "Drag a card as you work. When you submit it, the project lead approves.",
    icon: SquareKanban,
    tint: "var(--tint-peach)",
  },
  {
    view: "notes",
    title: "Record a meeting",
    line: "Press Start meeting and what is said becomes a note you can edit.",
    icon: Mic,
    tint: "var(--tint-sky)",
  },
  {
    view: "journal",
    title: "Share your papers",
    line: "List what you are writing and ask colleagues to review the draft.",
    icon: FilePen,
    tint: "var(--tint-lilac)",
  },
];

/** The top of the Overview: who the group is and how to use the hub. */
export function Landing({
  data,
  firstName,
  isAdmin,
  onOpen,
  onOpenCountry,
}: {
  data: HubExport;
  firstName: string;
  isAdmin: boolean;
  onOpen: (view: View) => void;
  onOpenCountry: (country: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#075e63] via-[#057f7b] to-[#2a6f9e] p-6 pb-14 text-white sm:p-10 sm:pb-20">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-24 h-44 w-44 sm:-top-20 sm:h-72 sm:w-72 rounded-full bg-[#ffd45e]/25"
        />
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-14 h-28 w-28 sm:-right-4 sm:-top-8 sm:h-44 sm:w-44 rounded-full bg-[#ffd45e]/40"
        />
        <div className="relative z-10 max-w-3xl">
          <p className="font-semibold text-[var(--pop)]">Hi, {firstName}!</p>
          <h1 className="heading mt-2 text-4xl font-semibold sm:text-5xl">
            WDCR Action Hub
          </h1>
          <p className="heading mt-3 text-lg font-medium sm:text-xl">
            Water Data for Climate Resilience Research Group (WDCR)
          </p>
          <p className="mt-4 whitespace-pre-line leading-7 text-white/90">
            {data.about || groupIntro}
          </p>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-5 flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/15 px-5 text-sm font-semibold"
            >
              <Pencil size={15} aria-hidden="true" />
              Edit this text
            </button>
          ) : null}
        </div>
        <div aria-hidden="true" className="water h-7 text-white/10" />
        <div
          aria-hidden="true"
          className="water water-slow h-4 text-white/15"
        />
      </section>

      <AboutGroup />

      <section aria-labelledby="how-to">
        <h2 id="how-to" className="heading text-xl font-semibold">
          How to use the hub
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map(({ icon: Icon, ...step }, index) => (
            <li key={step.view}>
              <button
                type="button"
                onClick={() => onOpen(step.view)}
                className="lift h-full w-full cursor-pointer rounded-3xl p-5 text-left"
                style={{ background: step.tint }}
              >
                <Icon size={26} aria-hidden="true" />
                <span className="heading mt-3 block font-semibold">
                  {index + 1}. {step.title}
                </span>
                <span className="mt-1.5 block text-sm leading-6">
                  {step.line}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <WorldMap data={data} onOpenCountry={onOpenCountry} />
        <section
          aria-labelledby="team"
          className="min-w-0 self-start rounded-3xl bg-[var(--surface)] p-6"
        >
          <h2 id="team" className="heading text-xl font-semibold">
            Our team
          </h2>
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-3">
            {data.config.team.members.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onOpen("people")}
                  className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-2xl p-2 text-sm font-semibold hover:bg-[var(--sunk)]"
                >
                  <Avatar name={name} size={52} />
                  <Name of={name} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {editing ? (
        <AboutDialog
          text={data.about || groupIntro}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </>
  );
}

function AboutDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const { saveAbout } = useHubActions();
  const { save, saving, message } = useSave(onClose);
  const [value, setValue] = useState(text);
  return (
    <Dialog title="About the group" guard={value !== text} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save(() => saveAbout({ text: value }));
        }}
      >
        <TextField
          label="What the group does"
          rows={10}
          value={value}
          onChange={setValue}
          maxLength={6000}
        />
        <FormEnd label="Save" saving={saving} message={message} />
      </form>
    </Dialog>
  );
}

function WorldMap({
  data,
  onOpenCountry,
}: {
  data: HubExport;
  onOpenCountry: (country: string) => void;
}) {
  const counts = new Map<string, number>();
  for (const project of data.projects)
    for (const country of countriesOf(project))
      counts.set(country, (counts.get(country) ?? 0) + 1);
  const places = [...counts].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  const label = (country: string, count: number) =>
    `${country}, ${count} ${count === 1 ? "project" : "projects"}`;
  return (
    <section
      aria-labelledby="where"
      className="min-w-0 rounded-3xl bg-[var(--surface)] p-6"
    >
      <h2 id="where" className="heading text-xl font-semibold">
        Where are we working?
      </h2>
      <div
        className="relative mt-4 overflow-hidden rounded-2xl bg-[var(--tint-sky)]"
        style={{ aspectRatio: `${MAP.width} / ${MAP.height}` }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--map)]"
          style={{ mask: "url(/world.svg) center / 100% 100% no-repeat" }}
        />
        {places.map(([country, count]) => {
          const point = mapPoint(country);
          return point ? (
            <button
              key={country}
              type="button"
              // The list below holds the same links for keyboards and readers.
              tabIndex={-1}
              aria-hidden="true"
              title={label(country, count)}
              onClick={() => onOpenCountry(country)}
              className="absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-2 border-[var(--surface)] bg-[#c2410c] text-[11px] font-bold text-white shadow hover:z-10 hover:scale-125"
              style={{
                left: `${(point.x / MAP.width) * 100}%`,
                top: `${(point.y / MAP.height) * 100}%`,
              }}
            >
              {count}
            </button>
          ) : null;
        })}
      </div>
      {places.length ? (
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {places.map(([country, count]) => (
            <li key={country}>
              <button
                type="button"
                aria-label={label(country, count)}
                onClick={() => onOpenCountry(country)}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[var(--sunk)] px-4 font-semibold hover:underline"
              >
                {country}
                <span className="font-normal text-[var(--muted)]">{count}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-[var(--muted)]">
          No project has a country yet. Open a project, press Edit details and
          add one to see it here.
        </p>
      )}
      <p className="mt-3 text-xs text-[var(--muted)]">
        Map: Natural Earth. Country positions: mledoze/countries (ODbL).
        District names: GeoNames (CC BY 4.0).
      </p>
    </section>
  );
}
