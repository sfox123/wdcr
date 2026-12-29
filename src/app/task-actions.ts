"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import { updateTaskStatus } from "@/lib/aws-write";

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

export async function claimTaskAction(formData: FormData) {
  const session = await requireMember();
  await updateTaskStatus({
    taskId: String(formData.get("taskId")),
    status: "assigned",
    userName: session.name,
    userEmail: session.email,
    isAdmin: isAdminEmail(session.email),
  });
  redirect("/?view=actions");
}

export async function updateTaskProgressAction(formData: FormData) {
  const session = await requireMember();
  await updateTaskStatus({
    taskId: String(formData.get("taskId")),
    status: formData.get("status") as "assigned" | "doing" | "blocked",
    progress: Number(formData.get("progress") || 0),
    note: String(formData.get("note") || ""),
    attachmentName: String(formData.get("attachmentName") || ""),
    attachmentKey: String(formData.get("attachmentKey") || ""),
    userName: session.name,
    userEmail: session.email,
    isAdmin: isAdminEmail(session.email),
  });
  redirect("/?view=actions");
}

export async function submitTaskAction(formData: FormData) {
  const session = await requireMember();
  await updateTaskStatus({
    taskId: String(formData.get("taskId")),
    status: "submitted",
    progress: Number(formData.get("progress") || 100),
    note: String(formData.get("note") || ""),
    attachmentName: String(formData.get("attachmentName") || ""),
    attachmentKey: String(formData.get("attachmentKey") || ""),
    userName: session.name,
    userEmail: session.email,
    isAdmin: isAdminEmail(session.email),
  });
  redirect("/?view=actions");
}

export async function finishTaskAction(formData: FormData) {
  const session = await requireMember();
  await updateTaskStatus({
    taskId: String(formData.get("taskId")),
    status: "done",
    note: String(formData.get("note") || ""),
    userName: session.name,
    userEmail: session.email,
    isAdmin: isAdminEmail(session.email),
  });
  redirect("/?view=actions");
}
