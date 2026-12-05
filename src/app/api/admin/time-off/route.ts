import { canManage, currentUser } from "@/lib/auth";
import { getBarber } from "@/lib/data";
import { addTimeOff, bookingsBetween, listTimeOff } from "@/lib/db";
import { isSlotTime, isValidDate, overlapsTimeOff, shopNow, toMinutes } from "@/lib/slots";

const MAX_DAYS = 90;
const daysBetween = (a: string, b: string) =>
  (Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000;

// GET /api/admin/time-off -> upcoming time off (owner: everyone, barber: own)
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const barberId = user.role === "barber" ? user.id : undefined;
  return Response.json({ timeOff: await listTimeOff(shopNow().date, barberId) });
}

// POST /api/admin/time-off  { barberId, dateFrom, dateTo, timeFrom?, timeTo?, note? }
// Leave timeFrom/timeTo empty for whole days.
export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const barber = getBarber(String(body?.barberId ?? ""));
  const dateFrom = String(body?.dateFrom ?? "");
  const dateTo = String(body?.dateTo ?? dateFrom);
  const timeFrom = body?.timeFrom ? String(body.timeFrom) : null;
  const timeTo = body?.timeTo ? String(body.timeTo) : null;
  const note = String(body?.note ?? "").trim().slice(0, 100);

  if (!barber) return Response.json({ error: "Unknown barber" }, { status: 400 });
  // Barbers may only add time off for themselves.
  if (!canManage(user, barber.id)) return Response.json({ error: "Forbidden" }, { status: 403 });

  if (!isValidDate(dateFrom) || !isValidDate(dateTo) || dateTo < dateFrom) {
    return Response.json({ error: "Invalid dates" }, { status: 400 });
  }
  if (dateTo < shopNow().date) return Response.json({ error: "Dates are in the past" }, { status: 400 });
  if (daysBetween(dateFrom, dateTo) > MAX_DAYS) {
    return Response.json({ error: `At most ${MAX_DAYS} days at once` }, { status: 400 });
  }
  // Either both times (part of a day) or neither (whole days).
  if (!!timeFrom !== !!timeTo) return Response.json({ error: "Give both times or none" }, { status: 400 });
  if (timeFrom && timeTo && (!isSlotTime(timeFrom) || !isSlotTime(timeTo) || toMinutes(timeTo) <= toMinutes(timeFrom))) {
    return Response.json({ error: "Invalid times" }, { status: 400 });
  }

  const period = { barber_id: barber.id, date_from: dateFrom, date_to: dateTo, time_from: timeFrom, time_to: timeTo, note };
  const id = await addTimeOff(period);

  // Existing bookings aren't cancelled automatically: the barber should contact those
  // clients first. We return them so the UI can show a warning.
  const conflicts = (await bookingsBetween(barber.id, dateFrom, dateTo)).filter((b) => overlapsTimeOff(b, period));
  return Response.json({ id, conflicts }, { status: 201 });
}
