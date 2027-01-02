import { NextResponse } from "next/server";
import { z } from "zod";
import { findPlaces } from "@/lib/places";

const searchSchema = z.object({
  q: z.string().trim().min(2).max(80),
  countries: z.array(z.string().max(80)).max(60),
});

/** Open data with nothing about the team in it, so it needs no sign-in. */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = searchSchema.safeParse({
    q: params.get("q"),
    countries: params.getAll("country"),
  });
  if (!parsed.success) return NextResponse.json([], { status: 400 });
  return NextResponse.json(findPlaces(parsed.data.q, parsed.data.countries), {
    headers: { "Cache-Control": "public, max-age=86400" },
  });
}
