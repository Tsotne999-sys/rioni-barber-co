import { currentUser } from "@/lib/auth";
import { listBookings } from "@/lib/db";
import { shopNow } from "@/lib/slots";

// GET /api/admin/bookings
// Owner gets every booking; a barber gets only their own.
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const barberId = user.role === "barber" ? user.id : undefined;
  return Response.json({ bookings: await listBookings(shopNow().date, barberId) });
}
