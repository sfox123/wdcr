import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/access";
import { createDownloadUrl } from "@/lib/s3";

export async function GET(request: Request) {
  const session = await auth();
  if (!isAllowedEmail(session?.user?.email)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!key.startsWith("uploads/")) {
    return NextResponse.json({ error: "invalid_file" }, { status: 400 });
  }
  return NextResponse.redirect(await createDownloadUrl(key));
}
