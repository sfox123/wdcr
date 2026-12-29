/**
 * Microsoft shows people as "Last, First (IWMI)" while the roster says
 * "First Last". These helpers treat both as the same person.
 */
export function displayName(name: string): string {
  const plain = name
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const [last, ...first] = plain.split(",").map((part) => part.trim());
  return first.length ? `${first.join(" ")} ${last}`.trim() : plain;
}

export function samePerson(a?: string, b?: string): boolean {
  const key = (name = "") =>
    displayName(name).toLowerCase().split(" ").filter(Boolean).sort().join(" ");
  return key(a) !== "" && key(a) === key(b);
}

/** Old records use these words where no owner was chosen. */
export function ownerOf(owner?: string): string {
  return !owner || ["Unassigned", "Not set"].includes(owner) ? "" : owner;
}
