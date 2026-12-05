import { checkCredentials, startSession } from "@/lib/auth";

// POST /api/auth/login  { username, password }
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "");
  const password = String(body?.password ?? "");

  const user = await checkCredentials(username, password);
  if (!user) {
    // A small delay makes guessing passwords slower.
    await new Promise((r) => setTimeout(r, 500));
    return Response.json({ error: "Wrong username or password" }, { status: 401 });
  }
  await startSession(user);
  return Response.json({ user });
}
