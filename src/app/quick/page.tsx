import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/access";
import { loadAwsHubData } from "@/lib/aws-data";
import { QuickAdd } from "./quick-add";

export default async function QuickPage() {
  const session = await auth();
  if (!session?.user || !isAllowedEmail(session.user.email))
    redirect("/signin");
  const data = await loadAwsHubData();
  const todayParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const todayPart = (type: "year" | "month" | "day") =>
    todayParts.find((part) => part.type === type)?.value ?? "";
  const today = `${todayPart("year")}-${todayPart("month")}-${todayPart("day")}`;

  return (
    <QuickAdd
      projects={data.projects}
      team={data.config.team.members}
      userName={session.user?.name ?? "WDCR member"}
      today={today}
    />
  );
}
