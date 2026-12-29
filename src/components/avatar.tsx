"use client";

import { createContext, useContext } from "react";
import { choose, defaultSeed } from "@/lib/avatar";
import { personKey } from "@/lib/people";

const backgrounds = [
  "#f7cdee",
  "#f9d9b8",
  "#b5e8f4",
  "#cbc3fb",
  "#bfe8d3",
  "#ffe08a",
];
const skins = ["#f6cfb2", "#e5ad84", "#c98a5e", "#a1673f", "#75462b"];
const hairs = ["#241c1a", "#4a2f22", "#7b4a2b", "#33343f", "#8d8f96"];
const shirts = ["#057f7b", "#e0785a", "#5a55c9", "#26415e", "#c9518e"];
/** Drawn behind the face, then on top of it. */
const hairStyles = [
  { back: "", front: "M11 19c-1-9 4-12 9-12s10 3 9 12c-2-5-5-6-9-6s-7 1-9 6Z" },
  {
    back: "M9 19c0-9 5-13 11-13s11 4 11 13v12H9Z",
    front: "M11 18c0-7 4-10 9-10s9 3 9 10c-6-1-9-3-11-6-1 3-4 5-7 6Z",
  },
  {
    back: "M20 1a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z",
    front: "M11 18c0-7 4-10 9-10s9 3 9 10c-3-4-5-5-9-5s-6 1-9 5Z",
  },
  {
    back: "M8 18a6 6 0 0 1 4-8 9 9 0 0 1 16 0 6 6 0 0 1 4 8 5 5 0 0 1-3 7H11a5 5 0 0 1-3-7Z",
    front: "M11 17c1-6 4-9 9-9s8 3 9 9c-3-2-4-4-5-4-2 2-6 2-8 0-1 0-3 2-5 4Z",
  },
  { back: "", front: "M12 15c1-5 4-7 8-7s7 2 8 7c-5-2-11-2-16 0Z" },
  { back: "", front: "" },
] as const;
const mouths = [
  "M16.500 25q3.500 3.500 7 0",
  "M17 25.500h6",
  "M17 25q3 2 6-.500",
] as const;

export function Face({ seed, size }: { seed: number; size: number }) {
  const style = choose(hairStyles, seed, 4);
  const skin = choose(skins, seed, 2);
  // Brown hair would disappear against the two darkest skin tones.
  const hair = choose(
    skins.indexOf(skin) < 3 ? hairs : ["#1c1514", "#2b2c38", "#a5a7ae"],
    seed,
    3,
  );
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="shrink-0 rounded-full"
    >
      <rect width="40" height="40" fill={choose(backgrounds, seed, 1)} />
      <path d={style.back} fill={hair} />
      <path
        d="M5 42c0-8 7-11 15-11s15 3 15 11Z"
        fill={choose(shirts, seed, 5)}
      />
      <path d="M16.500 26h7v6a3.500 3.500 0 0 1-7 0Z" fill={skin} />
      <ellipse cx="20" cy="20" rx="8.500" ry="9.500" fill={skin} />
      <path d={style.front} fill={hair} />
      <circle cx="16.500" cy="20" r="1.100" fill="#241c1a" />
      <circle cx="23.500" cy="20" r="1.100" fill="#241c1a" />
      <path
        d={choose(mouths, seed, 6)}
        fill="none"
        stroke="#241c1a"
        strokeWidth="1.200"
        strokeLinecap="round"
      />
      {choose([true, false, false], seed, 7) ? (
        <g fill="none" stroke="#241c1a">
          <circle cx="16.500" cy="20" r="3" />
          <circle cx="23.500" cy="20" r="3" />
          <path d="M19.500 20h1" />
        </g>
      ) : null}
    </svg>
  );
}

const Chosen = createContext<ReadonlyMap<string, number>>(new Map());
export const AvatarProvider = Chosen.Provider;

export function useAvatarSeed(name: string): number {
  return useContext(Chosen).get(personKey(name)) ?? defaultSeed(name);
}

/** Decorative: always put the person's name next to it or in `label`. */
export function Avatar({
  name,
  size = 28,
  label = false,
}: {
  name: string;
  size?: number;
  label?: boolean;
}) {
  const seed = useAvatarSeed(name);
  if (!name) {
    return (
      <span
        className="grid shrink-0 place-items-center rounded-full border border-dashed border-[var(--muted)] text-xs text-[var(--muted)]"
        style={{ width: size, height: size }}
      >
        <span aria-hidden="true">?</span>
        {label ? <span className="sr-only">No owner yet</span> : null}
      </span>
    );
  }
  return (
    <span title={label ? name : undefined} className="shrink-0">
      <Face seed={seed} size={size} />
      {label ? <span className="sr-only">{name}</span> : null}
    </span>
  );
}
