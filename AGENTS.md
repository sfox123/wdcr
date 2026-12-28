# WDCR Hub agent rules

- Read and follow `WDCR_HUB_BUILD_SPEC.md`.
- Next.js 16 App Router, strict TypeScript, React Compiler, `proxy.ts`.
- Supabase is the target database, auth, files and live-update service; RLS is the security boundary.
- Never put secrets in code, commits, logs or `NEXT_PUBLIC_*`.
- Keep dates as `YYYY-MM-DD` strings and use Asia/Colombo for "today".
- Server Components read; Server Actions write; every action checks the user and validates input.
- Keep the existing team, project and deliverable data; unknown values stay visible as "Not set".
- Build in the phase order. Do not invent people, dates, projects or progress figures.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
