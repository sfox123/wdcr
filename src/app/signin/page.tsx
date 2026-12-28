import { Sparkles } from "lucide-react";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/");
  const params = await searchParams;

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="w-full max-w-md rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] p-8 shadow-[0_24px_80px_rgba(12,42,57,.18)]">
        <div className="mb-8 inline-flex items-center gap-3 rounded-full bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)]">
          <Sparkles size={17} aria-hidden="true" />
          WDCR team space
        </div>
        <h1 className="heading text-4xl font-bold tracking-tight">
          Welcome to the Hub
        </h1>
        <p className="mt-3 leading-7 text-[var(--muted)]">
          Sign in with your CGIAR Microsoft account. Access is limited to the
          WDCR team.
        </p>
        {params.error === "AccessDenied" ? (
          <p
            role="alert"
            className="mt-5 rounded-xl bg-[var(--critical-soft)] p-4 text-sm text-[var(--critical)]"
          >
            This account is not on the approved list. Ask an administrator for
            access.
          </p>
        ) : null}
        <form
          action={async () => {
            "use server";
            await signIn("microsoft-entra-id", { redirectTo: "/" });
          }}
          className="mt-8"
        >
          <button
            type="submit"
            className="w-full rounded-2xl bg-[var(--rail)] px-5 py-4 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[var(--rail-active)]"
          >
            Continue with Microsoft
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-[var(--muted)]">
          Only approved team addresses can enter.
        </p>
      </section>
    </main>
  );
}
