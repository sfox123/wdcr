export default function Loading() {
  return (
    <main className="min-h-screen grid place-items-center">
      <div className="flex items-center gap-3 text-[var(--muted)]">
        <span className="h-3 w-3 animate-pulse rounded-full bg-[var(--accent)]" />
        Warming up the hub…
      </div>
    </main>
  );
}
