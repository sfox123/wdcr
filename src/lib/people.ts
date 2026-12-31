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

/** People whose team list name leaves out the surname in their address. */
const surnames: Record<string, string> = { "surya kiran": "guniganti" };

/** The name in lower case, with a surname the team list leaves out. */
export function fullName(name: string): string {
  const plain = displayName(name).toLowerCase();
  return surnames[plain] ? `${plain} ${surnames[plain]}` : plain;
}

/** The same for every way of writing one person's name. */
export function personKey(name = ""): string {
  return fullName(name).split(" ").filter(Boolean).sort().join(" ");
}

export function samePerson(a?: string, b?: string): boolean {
  return personKey(a) !== "" && personKey(a) === personKey(b);
}

/** Old records use these words where no owner was chosen. */
export function ownerOf(owner?: string): string {
  return !owner || ["Unassigned", "Not set"].includes(owner) ? "" : owner;
}

/** The first imported projects keep their lead in "owner". */
export const leadOf = (project: { lead?: string; owner?: string }) =>
  ownerOf(project.lead) || ownerOf(project.owner);
