/**
 * Rebuilds data/places.json, the provinces and districts people can search.
 *
 * Download admin1CodesASCII.txt, admin2Codes.txt and countryInfo.txt from
 * https://download.geonames.org/export/dump/ into one folder, then run
 * `npx tsx scripts/build-places.ts <folder>`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { countryNames } from "../src/lib/countries";

const folder = process.argv[2];
if (!folder) throw new Error("Give the folder with the GeoNames files.");
const read = (file: string) =>
  readFileSync(join(folder, file), "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("\t"));

// Where GeoNames and the hub's own country list use different names.
const ours: Record<string, string> = {
  CD: "DR Congo",
  CV: "Cape Verde",
  NL: "Netherlands",
  PS: "Palestine",
  ST: "São Tomé and Príncipe",
  TL: "Timor-Leste",
  TR: "Türkiye",
  VA: "Vatican City",
};
const countries = new Map<string, string>();
for (const row of read("countryInfo.txt")) {
  const name = ours[row[0]] ?? row[4];
  if (countryNames.includes(name)) countries.set(row[0], name);
}
const missing = countryNames.filter(
  (name) => ![...countries.values()].includes(name),
);
if (missing.length) throw new Error(`No code for ${missing.join(", ")}`);

const areas = new Map<string, { name: string; districts: string[] }>();
for (const [code, name] of read("admin1CodesASCII.txt"))
  areas.set(code, { name, districts: [] });
for (const [code, name] of read("admin2Codes.txt")) {
  const parent = code.split(".").slice(0, 2).join(".");
  // Some districts belong to a province GeoNames does not list.
  if (!areas.has(parent)) areas.set(parent, { name: "", districts: [] });
  areas.get(parent)?.districts.push(name);
}

const lines: string[] = [];
for (const [code, { name, districts }] of areas) {
  const country = countries.get(code.split(".")[0]);
  if (country)
    lines.push([country, name, [...new Set(districts)].sort().join("|")].join("\t"));
}
writeFileSync(
  "data/places.json",
  `${JSON.stringify({
    source: "GeoNames (geonames.org), Creative Commons Attribution 4.0",
    areas: lines.sort().join("\n"),
  })}\n`,
);
console.log(`${lines.length} provinces in ${countries.size} countries`);
