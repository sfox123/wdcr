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
