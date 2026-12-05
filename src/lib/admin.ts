// Simple admin protection for a portfolio project.
// Set ADMIN_PASSWORD in env vars. For a real business, use proper auth.
export function isAdmin(req: Request) {
  const expected =
    process.env.ADMIN_PASSWORD ?? (process.env.NODE_ENV === "production" ? undefined : "admin123");
  if (!expected) return false; // never allow a default password in production
  return req.headers.get("x-admin-password") === expected;
}
