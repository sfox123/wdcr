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
  "actions",
  "notes",
  "people",
]);

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const params = await searchParams;
  const initialView = views.has(params.view as View)
    ? (params.view as View)
    : "overview";

  return (
    <Dashboard
      data={await loadAwsHubData()}
      today={colomboDay()}
      userName={session.user.name ?? "WDCR member"}
      userEmail={session.user.email ?? "Email not set"}
      initialView={initialView}
      isAdmin={isAdminEmail(session.user.email)}
    />
  );
}
