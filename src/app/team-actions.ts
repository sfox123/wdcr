"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import { aiReady, writeSummary } from "@/lib/ai";
import { loadAwsHubData } from "@/lib/aws-data";
import { colomboDay } from "@/lib/dates";
import { personFacts, projectFacts } from "@/lib/facts";
import { displayName, personKey } from "@/lib/people";
import {
  type EventInput,
  eventSchema,
  type IdeaInput,
  ideaSchema,
  placeSchema,
} from "@/lib/team-items";
import {
  countAiRun,
  likeIdea,
  moveIdea,
  removeItem,
  saveEvent,
  saveIdea,
  saveSummary,
} from "@/lib/team-write";
import type { Actor } from "@/lib/work";

async function member(): Promise<Actor | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || !isAllowedEmail(email)) return null;
  return {
    name: session.user?.name ?? "",
    email,
    isAdmin: isAdminEmail(email),
  };
}

/** Checks the person and the input, saves, then shows the new data. */
async function run<T>(
  schema: z.ZodType<T>,
  input: unknown,
  save: (value: T, actor: Actor) => Promise<boolean>,
): Promise<boolean> {
  const actor = await member();
  const parsed = schema.safeParse(input);
  if (!actor || !parsed.success) return false;
  try {
    if (!(await save(parsed.data, actor))) return false;
  } catch (error) {
    console.error("team_save_failed", error instanceof Error && error.name);
    return false;
  }
  refresh();
  return true;
}

const idSchema = z.string().min(1).max(80);

export async function saveEventAction(input: EventInput) {
  return run(eventSchema, input, saveEvent);
}

export async function removeEventAction(id: string) {
  return run(idSchema, id, (value, actor) => removeItem("EVENT", value, actor));
}

export async function saveIdeaAction(input: IdeaInput) {
  return run(ideaSchema, input, saveIdea);
}

export async function removeIdeaAction(id: string) {
  return run(idSchema, id, (value, actor) => removeItem("IDEA", value, actor));
}

/** Anyone on the team may move or like a note. */
export async function moveIdeaAction(input: {
  id: string;
  x: number;
  y: number;
}) {
  return run(placeSchema, input, ({ id, x, y }) => moveIdea(id, x, y));
}

export async function likeIdeaAction(input: { id: string; liked: boolean }) {
  return run(
    z.object({ id: idSchema, liked: z.boolean() }),
    input,
    ({ id, liked }, actor) => likeIdea(id, liked, actor),
  );
}

const subjectSchema = z.object({
  kind: z.enum(["project", "person"]),
  /** A project id or a person's name. */
  ref: z.string().min(1).max(120),
});

export async function summariseAction(input: {
  kind: "project" | "person";
  ref: string;
}): Promise<"ok" | "off" | "limit" | "failed"> {
  const actor = await member();
  const parsed = subjectSchema.safeParse(input);
  if (!actor || !parsed.success) return "failed";
  if (!aiReady()) return "off";
  const { kind, ref } = parsed.data;
  const today = colomboDay();
  try {
    const data = await loadAwsHubData();
    const facts =
      kind === "project"
        ? projectFacts(data, ref, today)
        : personFacts(data, ref, today);
    if (!facts) return "failed";
    if (!(await countAiRun(actor.email, today))) return "limit";
    const text = await writeSummary(facts);
    if (!text) return "failed";
    await saveSummary({
      id: `${kind}-${kind === "person" ? personKey(ref) : ref}`,
      text,
      createdAt: new Date().toISOString(),
      by: displayName(actor.name),
    });
  } catch (error) {
    console.error("ai_summary_failed", error instanceof Error && error.name);
    return "failed";
  }
  refresh();
  return "ok";
}
