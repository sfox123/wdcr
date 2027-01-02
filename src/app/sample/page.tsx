import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { colomboDay } from "@/lib/dates";
import { SampleHub } from "./sample-hub";

export const metadata: Metadata = { title: "WDCR Action Hub sample" };

/** Invented data only. Open to all on a developer's computer, team only online. */
export default async function SamplePage() {
  const session = await auth();
  if (!session?.user && process.env.NODE_ENV === "production")
    redirect("/signin");
  return (
    <SampleHub
      today={colomboDay()}
      userName={session?.user?.name ?? "Sam Perera"}
    />
  );
}
