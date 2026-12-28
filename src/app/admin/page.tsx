import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/access";
import { addProjectAction, addTeamMemberAction } from "./actions";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string }>;
}) {
  const session = await auth();
  if (!isAdminEmail(session?.user?.email)) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[var(--background)] p-5 sm:p-8">
      <section className="mx-auto max-w-5xl">
        <a
          href="/"
          className="text-sm font-semibold text-[var(--accent)] hover:underline"
        >
          ← Back to the Hub
        </a>
        <h1 className="heading mt-5 text-4xl font-bold">Fresh start</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[var(--muted)]">
          Add the real team and first project. The old demo records have been
          cleared.
        </p>

        {params.added ? (
          <p
            role="status"
            className="mt-5 rounded-2xl bg-[var(--ok-soft)] p-4 text-sm font-semibold text-[var(--ok)]"
          >
            {params.added === "project"
              ? "Project added."
              : "Team member added."}
          </p>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            action={addTeamMemberAction}
            className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-bold">Add a team member</h2>
            <label className="mt-5 block text-sm font-semibold">
              Full name
              <input
                name="name"
                required
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <button
              type="submit"
              className="mt-5 cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white"
            >
              Add member
            </button>
          </form>

          <form
            action={addProjectAction}
            className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-bold">Add a project</h2>
            <label className="mt-5 block text-sm font-semibold">
              Project name
              <input
                name="name"
                required
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <label className="mt-4 block text-sm font-semibold">
              Description
              <textarea
                name="description"
                rows={3}
                className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
              />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Status
                <select
                  name="status"
                  defaultValue="Active"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Planned</option>
                  <option>Active</option>
                  <option>On hold</option>
                  <option>Completed</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Reporting
                <select
                  name="reporting"
                  defaultValue="Monthly"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                >
                  <option>Weekly</option>
                  <option>Fortnightly</option>
                  <option>Monthly</option>
                  <option>Quarterly</option>
                  <option>Six-monthly</option>
                  <option>Annual</option>
                  <option>None</option>
                </select>
              </label>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                Start date
                <input
                  name="startsOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
              <label className="block text-sm font-semibold">
                End date
                <input
                  name="endsOn"
                  type="date"
                  className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--background)] px-4 py-3"
                />
              </label>
            </div>
            <button
              type="submit"
              className="mt-5 cursor-pointer rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white"
            >
              Add project
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
