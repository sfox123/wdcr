import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Dashboard } from "@/components/dashboard";
import { isAdminEmail } from "@/lib/access";
import { aiReady } from "@/lib/ai";
import { loadAwsHubData } from "@/lib/aws-data";
import { colomboDay } from "@/lib/dates";

// Writing an AI summary can take most of a minute.
export const maxDuration = 60;

export default async function HomePage() {
  const session = await auth();
  if (!session?.user) redirect("/signin");

  return (
    <Dashboard
      data={await loadAwsHubData()}
      today={colomboDay()}
      userName={session.user.name ?? "WDCR member"}
      userEmail={session.user.email ?? "Email not set"}
      isAdmin={isAdminEmail(session.user.email)}
      aiReady={aiReady()}
    />
  );
}
