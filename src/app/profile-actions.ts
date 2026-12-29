"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/access";
import { MAX_SEED } from "@/lib/avatar";
import { saveAvatar } from "@/lib/aws-write";
import { personKey } from "@/lib/people";

const seedSchema = z.number().int().min(0).max(MAX_SEED);

/** People can change only their own avatar: the name comes from the session. */
export async function saveAvatarAction(seed: number): Promise<boolean> {
  const session = await auth();
  const person = personKey(session?.user?.name ?? "");
  const parsed = seedSchema.safeParse(seed);
  if (!isAllowedEmail(session?.user?.email) || !person || !parsed.success)
    return false;
  try {
    await saveAvatar(person, parsed.data);
  } catch (error) {
    console.error("avatar_save_failed", error instanceof Error && error.name);
    return false;
  }
  refresh();
  return true;
}
