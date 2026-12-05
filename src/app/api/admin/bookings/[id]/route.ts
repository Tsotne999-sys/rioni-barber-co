import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { deleteBooking } from "@/lib/db";

export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/admin/bookings/[id]">) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const ok = await deleteBooking(Number(id));
  return ok ? new Response(null, { status: 204 }) : Response.json({ error: "Not found" }, { status: 404 });
}
