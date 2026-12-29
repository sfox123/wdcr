"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/access";
import { addTeamMember } from "@/lib/aws-write";

async function requireAdmin() {
  const session = await auth();
  if (!isAdminEmail(session?.user?.email)) {
    throw new Error("admin_access_required");
  }
}

const memberSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

export async function addTeamMemberAction(formData: FormData) {
  await requireAdmin();
  const parsed = memberSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    throw new Error("invalid_team_member");
  }

  const added = await addTeamMember(parsed.data.name);
  redirect(added ? "/admin?added=member" : "/admin?added=already");
}
