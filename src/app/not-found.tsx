export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center p-5">
      <div className="text-center">
        <p className="heading text-7xl font-semibold text-[var(--accent)]">
          404
        </p>
        <h1 className="heading mt-3 text-3xl font-semibold">
          That page wandered off
        </h1>
        <p className="mt-3 text-[var(--muted)]">
          Head back to the hub to find your way.
        </p>
      </div>
    </main>
  );
}
