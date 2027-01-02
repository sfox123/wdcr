// Large, so only the /api/places route may import this, never a component.
import data from "../../data/places.json";
import { fold, type Place } from "./place-text";

type Entry = Place & { key: string; order: number };
let entries: Entry[] | null = null;

function load(): Entry[] {
  const all: Entry[] = [];
  const add = (name: string, area: string, country: string) => {
    if (name) all.push({ name, area, country, key: fold(name), order: 0 });
  };
  for (const line of data.areas.split("\n")) {
    const [country, province, districts] = line.split("\t");
    add(province, "", country);
    for (const name of districts ? districts.split("|") : [])
      add(name, province, country);
  }
  return all;
}

/** Provinces and districts by name, those in `countries` first. */
export function findPlaces(
  query: string,
  countries: string[] = [],
  limit = 8,
): Place[] {
  const wanted = fold(query);
  if (wanted.length < 2) return [];
  entries ??= load();
  const found: Entry[] = [];
  for (const entry of entries) {
    const starts = entry.key.startsWith(wanted);
    if (!starts && !entry.key.includes(` ${wanted}`)) continue;
    const order =
      (countries.includes(entry.country) ? 0 : 2) + (starts ? 0 : 1);
    found.push({ ...entry, order });
  }
  return found
    .sort(
      (a, b) =>
        a.order - b.order ||
        a.key.length - b.key.length ||
        a.name.localeCompare(b.name) ||
        a.country.localeCompare(b.country),
    )
    .slice(0, limit)
    .map(({ name, area, country }) => ({ name, area, country }));
}
