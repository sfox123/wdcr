"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/access";
import { addProject, addTeamMember } from "@/lib/aws-write";

async function requireAdmin() {
  const session = await auth();
  if (!isAdminEmail(session?.user?.email)) {
    throw new Error("admin_access_required");
  }
}

const projectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000),
  status: z.enum(["Planned", "Active", "On hold", "Completed"]),
  startsOn: z.string().optional(),
  endsOn: z.string().optional(),
  reporting: z.enum([
    "Weekly",
    "Fortnightly",
    "Monthly",
    "Quarterly",
    "Six-monthly",
    "Annual",
    "None",
  ]),
});

const memberSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

export async function addProjectAction(formData: FormData) {
  await requireAdmin();
  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    status: formData.get("status"),
    startsOn: formData.get("startsOn") || undefined,
    endsOn: formData.get("endsOn") || undefined,
    reporting: formData.get("reporting"),
  });

  if (!parsed.success) {
    throw new Error("invalid_project");
  }

  await addProject(parsed.data);
  redirect("/admin?added=project");
}

export async function addTeamMemberAction(formData: FormData) {
  await requireAdmin();
  const parsed = memberSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    throw new Error("invalid_team_member");
  }

  await addTeamMember(parsed.data.name);
  redirect("/admin?added=member");
}
