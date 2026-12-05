import { currentUser } from "@/lib/auth";

// GET /api/auth/me -> { user } or { user: null }
export async function GET() {
  return Response.json({ user: await currentUser() });
}
