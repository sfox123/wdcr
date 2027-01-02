import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/access";
import { uploadLimits } from "@/lib/files";
import { createUploadUrl } from "@/lib/s3";

const uploadSchema = z
  .object({
    fileName: z.string().min(1).max(180),
    contentType: z.string().min(1).max(100),
    size: z.number().int().min(1),
    kind: z.enum(["attachment", "recording"]).default("attachment"),
  })
  .refine(({ size, kind }) => size <= uploadLimits[kind]);

export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || !isAllowedEmail(email)) {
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
  const key = `uploads/${email.toLowerCase()}/${randomUUID()}-${safeName}`;
  const url = await createUploadUrl(
    key,
    parsed.data.contentType,
    parsed.data.size,
  );

  return NextResponse.json({ url, key });
}
