import { displayName } from "./people";

export function allowedEmails() {
  return new Set(
    (process.env.ALLOWED_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function adminEmails() {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAllowedEmail(email?: string | null) {
  return Boolean(email && allowedEmails().has(email.toLowerCase()));
}

export function isAdminEmail(email?: string | null) {
  return Boolean(email && adminEmails().has(email.toLowerCase()));
}

/**
 * The approved address of someone on the team list, which holds names only.
 * Addresses look like "s.surname"; a few people have the names swapped.
 * Returns undefined unless exactly one address fits.
 */
export function memberEmail(name: string): string | undefined {
  const parts = displayName(name).toLowerCase().split(" ").filter(Boolean);
  const fits = [...allowedEmails()].filter((email) => {
    const local = email.split("@")[0];
    return parts.some((first, i) =>
      parts.some((last, j) => i !== j && local === `${first[0]}.${last}`),
    );
  });
  return fits.length === 1 ? fits[0] : undefined;
}
