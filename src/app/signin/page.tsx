import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { Logo } from "@/components/logo";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/");
  const params = await searchParams;
  // Return to the link they opened, but only ever inside the hub.
  const next = params.callbackUrl ?? "";
  const redirectTo = /^\/(?![/\\])/.test(next) ? next : "/";

  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-8">
        <div className="mb-6">
          <Logo size={64} />
        </div>
        <h1 className="heading text-4xl font-semibold tracking-tight">
          Welcome to the WDCR Action Hub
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
            await signIn("microsoft-entra-id", { redirectTo });
          }}
          className="mt-8"
        >
          <button
            type="submit"
            className="w-full rounded-full bg-[var(--accent)] px-5 py-4 font-semibold text-[var(--on-accent)]"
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
