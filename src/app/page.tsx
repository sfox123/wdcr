import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Dashboard, type View } from "@/components/dashboard";
import { isAdminEmail } from "@/lib/access";
import { loadAwsHubData } from "@/lib/aws-data";
import { colomboDay } from "@/lib/dates";

const views = new Set<View>([
  "overview",
  "projects",
  "deliverables",
  "board",
  "notes",
  "people",
]);

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; item?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const params = await searchParams;
  // Links saved while the board was called Actions still work.
  const view = params.view === "actions" ? "board" : params.view;
  const initialView = views.has(view as View) ? (view as View) : "overview";

  return (
    <Dashboard
      data={await loadAwsHubData()}
      today={colomboDay()}
      userName={session.user.name ?? "WDCR member"}
      userEmail={session.user.email ?? "Email not set"}
      initialView={initialView}
      initialItem={params.item}
      isAdmin={isAdminEmail(session.user.email)}
    />
  );
}
