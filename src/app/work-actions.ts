"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import type { WorkError, WorkFile } from "@/lib/work";
import { saveWork } from "@/lib/work-write";

const changeSchema = z.object({
  kind: z.enum(["task", "deliverable"]),
  id: z.string().min(1).max(80),
  stage: z.enum(["pending", "doing", "blocked", "review", "done"]).optional(),
  note: z.string().trim().max(4000).default(""),
  progress: z.number().int().min(0).max(100).optional(),
  content: z.string().trim().max(20000).optional(),
  files: z
    .array(
      z.union([
        z.object({
          name: z.string().trim().min(1).max(180),
          key: z.string().startsWith("uploads/").max(500),
        }),
        z.object({
          name: z.string().trim().min(1).max(500),
          url: z.url({ protocol: /^https$/ }).max(2000),
        }),
      ]),
    )
    .max(10)
    .default([]),
  claim: z.boolean().default(false),
});

export async function saveWorkAction(
  input: Omit<z.input<typeof changeSchema>, "files"> & { files?: WorkFile[] },
): Promise<{ ok: true } | { ok: false; error: WorkError }> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || !isAllowedEmail(email))
    return { ok: false, error: "not_allowed" };

  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  try {
    const error = await saveWork(parsed.data, {
      name: session.user?.name ?? "",
      email,
      isAdmin: isAdminEmail(email),
    });
    if (error) return { ok: false, error };
  } catch (error) {
    console.error("work_save_failed", error instanceof Error && error.name);
    return { ok: false, error: "failed" };
  }
  refresh();
  return { ok: true };
}
