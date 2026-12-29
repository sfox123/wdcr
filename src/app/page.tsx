import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Dashboard } from "@/components/dashboard";
import { isAdminEmail } from "@/lib/access";
import { loadAwsHubData } from "@/lib/aws-data";
import { colomboDay } from "@/lib/dates";
import { toView } from "@/lib/views";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; item?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const params = await searchParams;

  return (
    <Dashboard
      data={await loadAwsHubData()}
      today={colomboDay()}
      userName={session.user.name ?? "WDCR member"}
      userEmail={session.user.email ?? "Email not set"}
      initialView={toView(params.view)}
      initialItem={params.item}
      isAdmin={isAdminEmail(session.user.email)}
    />
  );
}
