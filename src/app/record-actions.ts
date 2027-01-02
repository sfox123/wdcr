"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import { aiReady, writeNoteSummary } from "@/lib/ai";
import { colomboDay } from "@/lib/dates";
import {
  archiveRecord,
  readNote,
  saveAbout,
  saveArticle,
  saveDeliverable,
  saveNote,
  savePartner,
  saveProfile,
  saveProject,
  saveSession,
  saveTask,
} from "@/lib/record-write";
import {
  type ArticleInput,
  aboutSchema,
  articleSchema,
  type DeliverableInput,
  deliverableSchema,
  type NoteInput,
  noteSchema,
  type PartnerInput,
  type ProfileInput,
  type ProjectInput,
  partnerSchema,
  profileSchema,
  projectSchema,
  type RecordKind,
  recordKinds,
  type Saved,
  type SessionInput,
  sessionSchema,
  type TaskInput,
  taskSchema,
} from "@/lib/records";
import { countAiRun } from "@/lib/team-write";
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
async function run<S extends z.ZodType>(
  schema: S,
  input: unknown,
  save: (value: z.output<S>, actor: Actor) => Promise<Saved>,
): Promise<Saved> {
  const actor = await member();
  if (!actor) return { ok: false, error: "not_allowed" };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  try {
    const saved = await save(parsed.data, actor);
    if (saved.ok) refresh();
    return saved;
  } catch (error) {
    console.error("record_save_failed", error instanceof Error && error.name);
    return { ok: false, error: "failed" };
  }
}

export async function saveProjectAction(input: ProjectInput) {
  return run(projectSchema, input, saveProject);
}
export async function saveDeliverableAction(input: DeliverableInput) {
  return run(deliverableSchema, input, saveDeliverable);
}
export async function saveTaskAction(input: TaskInput) {
  return run(taskSchema, input, saveTask);
}
export async function saveNoteAction(input: NoteInput) {
  return run(noteSchema, input, saveNote);
}
export async function saveProfileAction(input: ProfileInput) {
  return run(profileSchema, input, saveProfile);
}
export async function saveSessionAction(input: SessionInput) {
  return run(sessionSchema, input, saveSession);
}
export async function saveArticleAction(input: ArticleInput) {
  return run(articleSchema, input, saveArticle);
}
export async function savePartnerAction(input: PartnerInput) {
  return run(partnerSchema, input, savePartner);
}
export async function saveAboutAction(input: { text: string }) {
  return run(aboutSchema, input, saveAbout);
}
export async function removeRecordAction(input: {
  kind: RecordKind;
  id: string;
}) {
  return run(
    z.object({ kind: z.enum(recordKinds), id: z.string().min(1).max(80) }),
    input,
    archiveRecord,
  );
}

/** The full text of a note, which is not sent with the page. */
export async function readNoteAction(id: string): Promise<string | null> {
  if (!(await member()) || typeof id !== "string" || !id || id.length > 80)
    return null;
  return (await readNote(id))?.body ?? null;
}

export async function draftNoteAction(
  text: string,
): Promise<
  { ok: true; text: string } | { ok: false; error: "off" | "limit" | "failed" }
> {
  const actor = await member();
  const parsed = z.string().trim().min(20).max(120_000).safeParse(text);
  if (!actor || !parsed.success) return { ok: false, error: "failed" };
  if (!aiReady()) return { ok: false, error: "off" };
  try {
    if (!(await countAiRun(actor.email, colomboDay())))
      return { ok: false, error: "limit" };
    const summary = await writeNoteSummary(parsed.data);
    return summary
      ? { ok: true, text: summary }
      : { ok: false, error: "failed" };
  } catch (error) {
    console.error("ai_note_failed", error instanceof Error && error.name);
    return { ok: false, error: "failed" };
  }
}
