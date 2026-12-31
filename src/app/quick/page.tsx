import { redirect } from "next/navigation";

/** Quick add is a window in the hub now. Saved links to this page still work. */
export default async function QuickPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; title?: string }>;
}) {
  const { tab, title } = await searchParams;
  redirect(
    `/?${new URLSearchParams({
      add: tab ?? "task",
      ...(title ? { title: title.slice(0, 180) } : {}),
    })}`,
  );
}
