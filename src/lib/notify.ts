import "server-only";

import { memberEmail } from "@/lib/access";
import { sendEmail } from "@/lib/email";
import { displayName } from "@/lib/people";

/**
 * Tells someone they were given work. The work is already saved, so a failed
 * email is logged and never stops the page.
 */
export async function notifyAssigned(work: {
  kind: "task" | "deliverable";
  id: string;
  title: string;
  owner: string;
  due?: string;
  assignedBy: string;
}) {
  if (!work.owner) return;
  const to = memberEmail(work.owner);
  if (!to) {
    console.warn("assignment_email_skipped", "no_matching_address");
    return;
  }
  const hub = process.env.NEXT_PUBLIC_APP_URL ?? "";
  try {
    await sendEmail({
      to: [to],
      subject: `WDCR Hub: new ${work.kind} for you`,
      text: [
        `Hello ${displayName(work.owner)},`,
        `${displayName(work.assignedBy)} assigned you a ${work.kind}: ${work.title}`,
        `Due: ${work.due || "Not set"}`,
        `Open it: ${hub}/?view=${work.kind === "task" ? "board" : "deliverables"}&item=${work.kind}-${work.id}`,
      ].join("\n\n"),
    });
  } catch (error) {
    console.error(
      "assignment_email_failed",
      error instanceof Error && error.name,
    );
  }
}
