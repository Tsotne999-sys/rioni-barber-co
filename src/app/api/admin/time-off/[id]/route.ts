import type { NextRequest } from "next/server";
import { canManage, currentUser } from "@/lib/auth";
import { deleteTimeOff, getTimeOff } from "@/lib/db";

// DELETE /api/admin/time-off/:id  (owner: any, barber: own)
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/time-off/[id]">) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const period = await getTimeOff(Number(id));
  if (!period || !canManage(user, period.barber_id)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await deleteTimeOff(period.id);
  return new Response(null, { status: 204 });
}
