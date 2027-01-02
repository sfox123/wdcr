"use client";

import { MapPin, Search, X } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { countryNames } from "@/lib/countries";
import { fold, type Place, typedPlace, withPlace } from "@/lib/place-text";

type Option = { key: string; label: string; detail?: string };

/** A text box with a list of matches under it. */
function SearchBox({
  label,
  placeholder,
  value,
  onType,
  options,
  onPick,
  onLeave,
  status,
  maxLength,
  icon,
}: {
  label: string;
  placeholder: string;
  value: string;
  onType: (value: string) => void;
  options: Option[];
  onPick: (key: string) => void;
  onLeave?: () => void;
  /** Said under the box when there is no list to show. */
  status?: string;
  maxLength: number;
  icon: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const shown = open && options.length > 0;
  const active = Math.min(at, options.length - 1);
  const pick = (key: string) => {
    onPick(key);
    setOpen(false);
  };
  const move = (next: number) => {
    setAt(next);
    document
      .getElementById(`${id}-${next}`)
      ?.scrollIntoView({ block: "nearest" });
  };
  return (
    <div className="relative">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative mt-1.5">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
          {icon}
        </span>
        <input
          id={id}
          role="combobox"
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown ? `${id}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          maxLength={maxLength}
          onChange={(event) => {
            onType(event.target.value);
            setAt(0);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onLeave?.();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!options.length) return;
              event.preventDefault();
              if (!open) setOpen(true);
              else
                move(
                  (active +
                    (event.key === "ArrowDown" ? 1 : -1) +
                    options.length) %
                    options.length,
                );
            } else if (event.key === "Enter") {
              // Never saves the form while someone is still searching.
              event.preventDefault();
              if (shown) pick(options[active].key);
            } else if (event.key === "Escape" && shown) {
              // Closes the list only, not the window around it.
              event.preventDefault();
              setOpen(false);
            }
          }}
          className="field pl-10!"
        />
      </div>
      {shown ? (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="pop absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-[var(--shadow-lift)]"
        >
          {options.map((option, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the text box handles the keys
            <div
              key={option.key}
              id={`${id}-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              onPointerMove={() => setAt(index)}
              // Keeps the focus in the text box.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(option.key)}
              className={`cursor-pointer rounded-xl px-3 py-2 text-sm ${index === active ? "bg-[var(--accent-soft)]" : ""}`}
            >
              <span className="block font-semibold">{option.label}</span>
              {option.detail ? (
                <span className="block text-[var(--muted)]">
                  {option.detail}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      <p role="status" className="text-xs text-[var(--muted)]">
        {status && open && !shown ? (
          <span className="mt-1.5 block">{status}</span>
        ) : null}
      </p>
    </div>
  );
}

/** Countries and the districts in them, both found by typing. */
export function WhereFields({
  countries,
  onCountries,
  place,
  onPlace,
  used,
}: {
  countries: string[];
  onCountries: (value: string[]) => void;
  place: string;
  onPlace: (value: string) => void;
  /** Places already on other projects, offered first. */
  used: string[];
}) {
  const [country, setCountry] = useState("");
  const [found, setFound] = useState<{ for: string; places: Place[] }>({
    for: "",
    places: [],
  });
  const [failed, setFailed] = useState(false);

  const typed = typedPlace(place);
  const search = new URLSearchParams([
    ["q", typed],
    ...countries.map((name) => ["country", name]),
  ]).toString();
  const long = fold(typed).length >= 2;
  useEffect(() => {
    if (!long) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/places?${search}`, {
          signal: stop.signal,
        });
        if (!response.ok) throw new Error("search_failed");
        setFound({ for: search, places: await response.json() });
        setFailed(false);
      } catch {
        if (!stop.signal.aborted) setFailed(true);
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [search, long]);

  const wanted = fold(country);
  const matches = countryNames
    .filter((name) => !countries.includes(name))
    .filter((name) => ` ${fold(name)}`.includes(` ${wanted}`))
    .sort(
      (a, b) =>
        Number(fold(b).startsWith(wanted)) - Number(fold(a).startsWith(wanted)),
    );
  const addCountry = (name: string) => {
    if (!countries.includes(name)) onCountries([...countries, name]);
    setCountry("");
  };

  const before = long
    ? used
        .filter((name) => name !== place && fold(name).startsWith(fold(place)))
        .slice(0, 3)
    : [];
  // While the next answer loads, the last one stays so the list does not blink.
  const places = long
    ? found.places.filter((item) => fold(item.name).includes(fold(typed)))
    : [];
  const options = [
    ...before.map((name) => ({
      key: `used:${name}`,
      label: name,
      detail: "Used on another project",
    })),
    ...places.map((item, index) => ({
      key: String(index),
      label: item.name,
      detail: [item.area, item.country].filter(Boolean).join(", "),
    })),
  ];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <SearchBox
          label="Countries"
          placeholder="Search for a country"
          value={country}
          onType={setCountry}
          options={matches.map((name) => ({ key: name, label: name }))}
          onPick={addCountry}
          onLeave={() => {
            const exact = matches.find((name) => fold(name) === wanted);
            if (exact) addCountry(exact);
            else setCountry("");
          }}
          status={country ? "No country with that name." : undefined}
          maxLength={80}
          icon={<Search size={17} aria-hidden="true" />}
        />
        {countries.length ? (
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {countries.map((name) => (
              <li
                key={name}
                className="flex items-center gap-1 rounded-full bg-[var(--accent-soft)] py-1 pl-3.5 pr-1 font-semibold"
              >
                {name}
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  onClick={() =>
                    onCountries(countries.filter((old) => old !== name))
                  }
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <SearchBox
        label="District or province"
        placeholder="For example, Anuradhapura"
        value={place}
        onType={onPlace}
        options={options}
        onPick={(key) => {
          if (key.startsWith("used:")) {
            onPlace(key.slice(5));
            return;
          }
          const chosen = places[Number(key)];
          onPlace(withPlace(place, chosen.name).slice(0, 180));
          if (!countries.includes(chosen.country))
            onCountries([...countries, chosen.country]);
        }}
        status={
          !long
            ? undefined
            : failed
              ? "The search did not load. You can still type the place."
              : found.for === search
                ? "Not in the list. It is kept as you typed it."
                : "Searching…"
        }
        maxLength={180}
        icon={<MapPin size={17} aria-hidden="true" />}
      />
    </div>
  );
}
