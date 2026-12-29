import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { colomboDay } from "@/lib/dates";
import { toView } from "@/lib/views";
import { SampleHub } from "./sample-hub";

export const metadata: Metadata = { title: "WDCR Hub sample" };

/** Invented data only. Open to all on a developer's computer, team only online. */
export default async function SamplePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; item?: string }>;
}) {
  const session = await auth();
  if (!session?.user && process.env.NODE_ENV === "production")
    redirect("/signin");
  const { view, item } = await searchParams;
  return (
    <SampleHub
      today={colomboDay()}
      userName={session?.user?.name ?? "Sam Perera"}
      initialView={toView(view)}
      initialItem={item}
    />
  );
}
