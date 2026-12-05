import { isAdmin } from "@/lib/admin";
import { listBookings } from "@/lib/db";
import { shopNow } from "@/lib/slots";

export async function GET(req: Request) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ bookings: await listBookings(shopNow().date) });
}
