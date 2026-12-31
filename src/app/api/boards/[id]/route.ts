import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { isAdminEmail, isAllowedEmail } from "@/lib/access";
import { syncScene } from "@/lib/record-write";
import { elementSchema } from "@/lib/scene";

const syncSchema = z.object({
  /** The last drawing this browser received. */
  rev: z.number().int().min(0),
  elements: z.array(elementSchema).max(10_000),
});

const problems = { not_found: 404, too_large: 413, busy: 503 } as const;

/** Saves this person's changes and sends back everyone's. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || !isAllowedEmail(email))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = syncSchema.safeParse(await request.json().catch(() => null));
  const { id } = await params;
  if (!parsed.success || id.length > 80)
    return NextResponse.json({ error: "invalid" }, { status: 400 });

  try {
    const { rev, elements } = parsed.data;
    const scene = await syncScene(id, elements, {
      name: session.user?.name ?? "",
      email,
      isAdmin: isAdminEmail(email),
    });
    if (typeof scene === "string")
      return NextResponse.json({ error: scene }, { status: problems[scene] });
    // Nothing new: spare the browser the whole drawing.
    return scene.rev === rev
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json(scene);
  } catch (error) {
    console.error("board_sync_failed", error instanceof Error && error.name);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
