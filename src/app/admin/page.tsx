import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/access";
import { loadAwsHubData } from "@/lib/aws-data";
import { addTeamMemberAction } from "./actions";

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
  const { members } = (await loadAwsHubData()).config.team;

  return (
    <main className="min-h-screen bg-[var(--background)] p-5 sm:p-8">
      <section className="mx-auto max-w-5xl">
        <a
          href="/"
          className="text-sm font-semibold text-[var(--accent)] hover:underline"
        >
          ← Back to the Hub
        </a>
        <h1 className="heading mt-5 text-4xl font-semibold">Team</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[var(--muted)]">
          People listed here can be given work. Adding a name does not let
          someone sign in; their email must also be on the allowed list.
        </p>

        {params.added ? (
          <p
            role="status"
            className="mt-5 rounded-2xl bg-[var(--ok-soft)] p-4 text-sm font-semibold text-[var(--ok)]"
          >
            {params.added === "already"
              ? "That person is already on the team."
              : "Team member added."}
          </p>
        ) : null}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            action={addTeamMemberAction}
            className="rounded-3xl bg-[var(--surface)] p-6"
          >
            <h2 className="heading text-2xl font-semibold">
              Add a team member
            </h2>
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
              className="mt-5 cursor-pointer rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)]"
            >
              Add member
            </button>
          </form>
          <section className="rounded-3xl bg-[var(--surface)] p-6">
            <h2 className="heading text-2xl font-semibold">
              On the team ({members.length})
            </h2>
            <ul className="mt-5 space-y-3">
              {members.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>
        </div>
      </section>
    </main>
  );
}
