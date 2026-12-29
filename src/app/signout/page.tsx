import { LogOut } from "lucide-react";
import { signOut } from "@/auth";

export default function SignOutPage() {
  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="w-full max-w-md rounded-[2rem] border border-[var(--line)] bg-[var(--surface)] p-8 text-center shadow-[0_24px_80px_rgba(12,42,57,.18)]">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <LogOut size={24} aria-hidden="true" />
        </div>
        <h1 className="heading mt-5 text-3xl font-bold">
          Sign out of WDCR Hub?
        </h1>
        <p className="mt-3 leading-7 text-[var(--muted)]">
          This ends your WDCR Hub session on this browser.
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/signin" });
          }}
          className="mt-7"
        >
          <button
            type="submit"
            className="w-full cursor-pointer rounded-2xl bg-[var(--critical)] px-5 py-4 font-semibold text-white transition hover:-translate-y-0.5"
          >
            Sign out
          </button>
        </form>
        <a
          href="/"
          className="mt-4 block rounded-2xl px-5 py-3 font-semibold text-[var(--muted)] hover:bg-[var(--sunk)]"
        >
          Stay signed in
        </a>
      </section>
    </main>
  );
}
