import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { createUploadUrl } from "@/lib/s3";

const uploadSchema = z.object({
  fileName: z.string().min(1).max(180),
  contentType: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_upload" }, { status: 400 });
  }

  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_upload" }, { status: 400 });
  }

  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `uploads/${session.user.email.toLowerCase()}/${randomUUID()}-${safeName}`;
  const url = await createUploadUrl(key, parsed.data.contentType);

  return NextResponse.json({ url, key });
}
