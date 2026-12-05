import type { NextRequest } from "next/server";
import { getBarber, getService } from "@/lib/data";
import { takenBlocks } from "@/lib/db";
import { freeStartTimes } from "@/lib/slots";

// GET /api/availability?barber=luka&service=fade&date=2026-12-07
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const barber = getBarber(p.get("barber") ?? "");
  const service = getService(p.get("service") ?? "");
  const date = p.get("date") ?? "";
  if (!barber || !service) return Response.json({ error: "Unknown barber or service" }, { status: 400 });

  const times = freeStartTimes(date, service.duration, await takenBlocks(barber.id, date));
  return Response.json({ times });
}
