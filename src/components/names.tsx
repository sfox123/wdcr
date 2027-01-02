"use client";

import { createContext, useContext } from "react";
import { shortName } from "@/lib/people";

const Team = createContext<string[]>([]);
export const TeamProvider = Team.Provider;

/** Gives the first name of someone on the team. */
export function useShortName() {
  const team = useContext(Team);
  return (name: string) => shortName(name, team);
}

/** A first name, with the whole name when you point at it. */
export function Name({ of }: { of: string }) {
  const short = useShortName();
  return <span title={of}>{short(of)}</span>;
}
