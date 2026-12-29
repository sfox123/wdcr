"use server";

import { GetCommand } from "@aws-sdk/lib-dynamodb";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import { dynamo, dynamoTable } from "@/lib/aws";
import { addDeliverable, addNote, addProject, addTask } from "@/lib/aws-write";
import { notifyAssigned } from "@/lib/notify";
import { samePerson } from "@/lib/people";

async function requireMember() {
  const session = await auth();
  if (!isAllowedEmail(session?.user?.email)) {
    throw new Error("member_access_required");
  }
  return {
    name: session?.user?.name ?? "Not set",
    email: session?.user?.email ?? "",
  };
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
  leadName: z.string().trim().min(1),
});

const taskSchema = z.object({
  title: z.string().trim().min(2).max(180),
  projectId: z.string().optional(),
  ownerName: z.string().trim().optional(),
  dueOn: z.string().optional(),
});

const noteSchema = z.object({
  title: z.string().trim().min(2).max(180),
  projectId: z.string().optional(),
  heldOn: z.string().min(10).max(10),
  kind: z.enum([
    "Project meeting",
    "External partner",
    "Workshop or event",
    "Collaboration discussion",
    "Other",
  ]),
  place: z.enum(["In person", "Teams", "Zoom", "Other"]),
  withWhom: z.string().trim().max(180),
  body: z.string().trim().max(60000),
  summary: z.string().trim().max(2000),
  attachmentKey: z.string().trim().optional(),
  attachmentName: z.string().trim().optional(),
});

const deliverableSchema = z.object({
  title: z.string().trim().min(2).max(180),
  projectId: z.string().min(1),
  type: z.enum([
    "Report",
    "Data",
    "Tool",
    "Training",
    "Journal article",
    "Model",
    "Other",
  ]),
  ownerName: z.string().trim().optional(),
  dueOn: z.string().optional(),
  notes: z.string().trim().max(2000),
});

export async function createProjectAction(formData: FormData) {
  const session = await requireMember();
  const parsed = projectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    status: formData.get("status"),
    startsOn: formData.get("startsOn") || undefined,
    endsOn: formData.get("endsOn") || undefined,
    reporting: formData.get("reporting"),
    leadName: formData.get("leadName"),
  });
  if (!parsed.success) throw new Error("invalid_project");

  await addProject({
    ...parsed.data,
    creatorName: session.name,
    creatorEmail: session.email,
  });
  redirect("/?view=projects");
}

export async function createTaskAction(formData: FormData) {
  const session = await requireMember();
  const parsed = taskSchema.safeParse({
    title: formData.get("title"),
    projectId: formData.get("projectId") || undefined,
    ownerName: formData.get("ownerName") || undefined,
    dueOn: formData.get("dueOn") || undefined,
  });
  if (!parsed.success) throw new Error("invalid_task");

  const id = await addTask({
    ...parsed.data,
    ownerName: parsed.data.ownerName ?? "",
    creatorName: session.name,
    creatorEmail: session.email,
  });
  await notifyAssigned({
    kind: "task",
    id,
    title: parsed.data.title,
    owner: parsed.data.ownerName ?? "",
    due: parsed.data.dueOn,
    assignedBy: session.name,
  });
  redirect("/?view=board");
}

export async function createDeliverableAction(formData: FormData) {
  const session = await requireMember();
  const parsed = deliverableSchema.safeParse({
    title: formData.get("title"),
    projectId: formData.get("projectId"),
    type: formData.get("type"),
    ownerName: formData.get("ownerName") || undefined,
    dueOn: formData.get("dueOn") || undefined,
    notes: formData.get("notes") ?? "",
  });
  if (!parsed.success) throw new Error("invalid_deliverable");

  const project = await dynamo.send(
    new GetCommand({
      TableName: dynamoTable,
      Key: { PK: "DATA", SK: `PROJECT#${parsed.data.projectId}` },
    }),
  );
  const projectData = project.Item?.data;
  if (!projectData) throw new Error("project_not_found");

  const isLead =
    samePerson(projectData.lead, session.name) ||
    projectData.creatorEmail === session.email;
  if (!isLead && !isAdminEmail(session.email)) {
    throw new Error("deliverable_lead_required");
  }

  const id = await addDeliverable({
    ...parsed.data,
    ownerName: parsed.data.ownerName ?? "Not set",
    creatorName: session.name,
    creatorEmail: session.email,
  });
  await notifyAssigned({
    kind: "deliverable",
    id,
    title: parsed.data.title,
    owner: parsed.data.ownerName ?? "",
    due: parsed.data.dueOn,
    assignedBy: session.name,
  });
  redirect("/?view=board");
}

export async function createNoteAction(formData: FormData) {
  const session = await requireMember();
  const parsed = noteSchema.safeParse({
    title: formData.get("title"),
    projectId: formData.get("projectId") || undefined,
    heldOn: formData.get("heldOn"),
    kind: formData.get("kind"),
    place: formData.get("place"),
    withWhom: formData.get("withWhom") ?? "",
    body: formData.get("body") ?? "",
    summary: formData.get("summary") ?? "",
    attachmentKey: formData.get("attachmentKey") || undefined,
    attachmentName: formData.get("attachmentName") || undefined,
  });
  if (!parsed.success) throw new Error("invalid_note");

  await addNote({
    ...parsed.data,
    authorName: session.name,
    authorEmail: session.email,
  });
  redirect("/?view=notes");
}
