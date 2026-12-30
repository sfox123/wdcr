import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/access";
import { loadAwsHubData } from "@/lib/aws-data";
import { colomboDay } from "@/lib/dates";
import { QuickAdd } from "./quick-add";

export default async function QuickPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; title?: string }>;
}) {
  const session = await auth();
  if (!session?.user || !isAllowedEmail(session.user.email))
    redirect("/signin");
  const { tab, title } = await searchParams;
  const data = await loadAwsHubData();

  return (
    <QuickAdd
      projects={data.projects}
      team={data.config.team.members}
      userName={session.user?.name ?? "WDCR member"}
      today={colomboDay()}
      initialTitle={title?.slice(0, 180)}
      initialTab={tab === "task" ? "task" : "note"}
    />
  );
}
