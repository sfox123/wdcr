import "server-only";

import { allowedEmails, memberEmail } from "@/lib/access";
import type { TeamEvent } from "@/lib/data";
import { sendEmail } from "@/lib/email";
import { displayName } from "@/lib/people";

const HUB = "WDCR Action Hub";
const page = (query: string) =>
  `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/?${query}`;

/**
 * What the email is about is already saved, so a failed email is logged and
 * never stops the page.
 */
async function tell(to: string[], subject: string, lines: string[]) {
  if (!to.length) {
    console.warn("email_skipped", "no_matching_address");
    return;
  }
  try {
    await sendEmail({
      to,
      subject: `${HUB}: ${subject}`,
      text: lines.filter(Boolean).join("\n\n"),
    });
  } catch (error) {
    console.error("email_failed", error instanceof Error && error.name);
  }
}

const addresses = (names: string[]) => [
  ...new Set(names.flatMap((name) => memberEmail(name) ?? [])),
];

type Work = {
  kind: "task" | "deliverable";
  id: string;
  title: string;
};
const workPage = ({ kind, id }: Work) =>
  page(`view=${kind === "task" ? "board" : "projects"}&item=${kind}-${id}`);

export async function notifyAssigned(
  work: Work & { owner: string; due?: string; assignedBy: string },
) {
  if (!work.owner) return;
  await tell(addresses([work.owner]), `new ${work.kind} for you`, [
    `Hello ${displayName(work.owner)},`,
    `${displayName(work.assignedBy)} assigned you a ${work.kind}: ${work.title}`,
    `Due: ${work.due || "Not set"}`,
    `Open it: ${workPage(work)}`,
  ]);
}

export async function notifyApprover(
  work: Work & { approver: string; note: string; submittedBy: string },
) {
  await tell(addresses([work.approver]), `${work.kind} waiting for approval`, [
    `Hello ${displayName(work.approver)},`,
    `${displayName(work.submittedBy)} finished a ${work.kind} and needs your approval: ${work.title}`,
    work.note && `Their note: ${work.note}`,
    `Approve it or send it back: ${workPage(work)}`,
  ]);
}

export async function notifyEvent(
  event: Omit<TeamEvent, "by" | "byEmail">,
  who: "people" | "everyone",
  by: string,
) {
  const dates =
    event.start === event.end ? event.start : `${event.start} to ${event.end}`;
  await tell(
    who === "everyone" ? [...allowedEmails()] : addresses(event.people),
    `${event.title} (${event.start})`,
    [
      `${displayName(by)} shared an event with you: ${event.title}`,
      `${event.kind}, ${dates}`,
      event.place && `Place: ${event.place}`,
      event.people.length > 0 &&
        `Going: ${event.people.map(displayName).join(", ")}`,
      event.link && `Link: ${event.link}`,
      event.notes,
      `See it in the calendar: ${page("view=calendar")}`,
    ].filter((line) => line !== false),
  );
}

export async function notifyReviewers(article: {
  id: string;
  title: string;
  journal: string;
  deadline: string;
  link: string;
  notes: string;
  reviewers: string[];
  by: string;
}) {
  await tell(addresses(article.reviewers), "please review a paper", [
    `${displayName(article.by)} asked you to review: ${article.title}`,
    article.journal && `Journal: ${article.journal}`,
    `Deadline: ${article.deadline || "Not set"}`,
    article.link
      ? `Read the draft: ${article.link}`
      : "There is no link to the draft yet.",
    article.notes,
    `See it in the hub: ${page("view=journal")}`,
  ]);
}
