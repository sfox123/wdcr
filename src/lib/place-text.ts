/** A province or district. `area` is the province a district is in. */
export type Place = { name: string; area: string; country: string };

/** Plain lower-case letters, so "Sao" finds "São". */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The part being typed: what follows the last comma. */
export const typedPlace = (text: string) =>
  text.slice(text.lastIndexOf(",") + 1).trim();

/** Puts a chosen place where the typed part was. */
export const withPlace = (text: string, name: string) =>
  [
    ...new Set([
      ...text
        .split(",")
        .slice(0, -1)
        .map((part) => part.trim())
        .filter(Boolean),
      name,
    ]),
  ].join(", ");
