import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  const secret = request.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const recipients = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  if (recipients.length === 0) {
    return NextResponse.json({ error: "no_recipients" }, { status: 400 });
  }

  try {
    await sendEmail({
      to: recipients,
      subject: "WDCR Hub · weekly digest",
      html: "<h1>WDCR Hub</h1><p>Your weekly digest is ready. Open the hub to review overdue work, approvals and upcoming reports.</p>",
    });
    return NextResponse.json({ ok: true, recipients: recipients.length });
  } catch (error) {
    const code =
      error instanceof Error ? error.message : "email_notification_failed";
    return NextResponse.json({ error: code }, { status: 503 });
  }
}
