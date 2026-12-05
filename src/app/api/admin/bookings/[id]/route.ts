import { after, type NextRequest } from "next/server";
import { canManage, currentUser } from "@/lib/auth";
import { deleteBooking, getBooking } from "@/lib/db";
import { notifyCancelled } from "@/lib/notify";

// DELETE /api/admin/bookings/:id
// Owner can cancel any booking; a barber only their own.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]">) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const existing = await getBooking(Number(id));
  // Same 404 for "doesn't exist" and "not yours", so barbers can't probe other bookings.
  if (!existing || !canManage(user, existing.barber_id)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const booking = await deleteBooking(existing.id);
  if (!booking) return Response.json({ error: "Not found" }, { status: 404 });
  after(() => notifyCancelled(booking)); // runs after the response is sent
  return new Response(null, { status: 204 });
}
