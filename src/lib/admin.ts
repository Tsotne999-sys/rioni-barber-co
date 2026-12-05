// Very simple admin protection for a portfolio project.
// Set ADMIN_PASSWORD in .env.local. For a real business, use proper auth.
export function isAdmin(req: Request) {
  const expected = process.env.ADMIN_PASSWORD || "admin123";
  return req.headers.get("x-admin-password") === expected;
}
