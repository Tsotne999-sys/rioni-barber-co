import { currentUser, hashPassword, MIN_PASSWORD } from "@/lib/auth";
import { BARBERS, getBarber } from "@/lib/data";
import { listAccounts, setBarberPassword } from "@/lib/db";

// Owner-only: see which barbers can log in, and set their passwords.

// GET /api/admin/staff -> { staff: [{ barberId, hasPassword }] }
export async function GET() {
  const user = await currentUser();
  if (user?.role !== "owner") return Response.json({ error: "Forbidden" }, { status: 403 });
  const withPassword = new Set(await listAccounts());
  return Response.json({
    staff: BARBERS.map((b) => ({ barberId: b.id, hasPassword: withPassword.has(b.id) })),
  });
}

// POST /api/admin/staff  { barberId, password }
export async function POST(req: Request) {
  const user = await currentUser();
  if (user?.role !== "owner") return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const barber = getBarber(String(body?.barberId ?? ""));
  const password = String(body?.password ?? "");
  if (!barber) return Response.json({ error: "Unknown barber" }, { status: 400 });
  if (password.length < MIN_PASSWORD) {
    return Response.json({ error: `Password must be at least ${MIN_PASSWORD} characters` }, { status: 400 });
  }

  // Also logs that barber out of every device.
  await setBarberPassword(barber.id, await hashPassword(password));
  return new Response(null, { status: 204 });
}
