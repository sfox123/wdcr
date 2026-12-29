import { displayName, samePerson } from "./people";

/** The team until an administrator first changes the list. */
export const startingTeam = [
  "Giriraj Amarnath",
  "Dhyey Bhatpuria",
  "Niranga Alahacoon",
  "Kalpani Jayamini",
  "Shagar Thangaraj",
  "Surya Kiran",
  "Suman Padhee",
];

/** The list with one more person, or null if they are already on it. */
export function withMember(
  saved: string[] | undefined,
  name: string,
): string[] | null {
  const members = saved ?? startingTeam;
  return members.some((member) => samePerson(member, name))
    ? null
    : [...members, displayName(name)];
}
