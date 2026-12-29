"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="min-h-screen grid place-items-center p-5">
      <section className="max-w-md rounded-3xl bg-[var(--surface)] p-8 text-center shadow-lg">
        <h1 className="heading text-3xl font-semibold">The hub hit a snag</h1>
        <p className="mt-3 text-[var(--muted)]">
          Your work is safe. Try loading this view again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
