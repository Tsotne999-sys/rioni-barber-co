import { after, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { deleteBooking } from "@/lib/db";
import { notifyCancelled } from "@/lib/telegram";

export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]">) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const booking = await deleteBooking(Number(id));
  if (!booking) return Response.json({ error: "Not found" }, { status: 404 });
  after(() => notifyCancelled(booking)); // runs after the response is sent
  return new Response(null, { status: 204 });
}
