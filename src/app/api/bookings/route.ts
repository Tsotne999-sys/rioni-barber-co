import { after } from "next/server";
import { getBarber, getService } from "@/lib/data";
import { createBooking, SlotTakenError, takenBlocks } from "@/lib/db";
import { freeStartTimes } from "@/lib/slots";
import { notifyNewBooking } from "@/lib/notify";

// POST /api/bookings  { barber, service, date, time, name, phone }
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "Invalid JSON" }, { status: 400 });

  const barber = getBarber(String(body.barber ?? ""));
  const service = getService(String(body.service ?? ""));
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();

  if (!barber || !service) return Response.json({ error: "Unknown barber or service" }, { status: 400 });
  if (name.length < 2 || name.length > 60) return Response.json({ error: "Please enter your name" }, { status: 400 });
  if (!/^\+?[0-9 ]{9,15}$/.test(phone)) return Response.json({ error: "Please enter a valid phone number" }, { status: 400 });

  // Never trust the client: re-check that the slot is a valid, free start time.
  const free = freeStartTimes(date, service.duration, await takenBlocks(barber.id, date));
  if (!free.includes(time)) {
    return Response.json({ error: "Sorry, that time is no longer available" }, { status: 409 });
  }

  try {
    const booking = {
      barber_id: barber.id,
      service_id: service.id,
      date,
      start_time: time,
      duration: service.duration,
      name,
      phone,
    };
    const id = await createBooking(booking);
    // Notify the barber after the response is sent, so the customer never waits for WhatsApp/Telegram.
    after(() => notifyNewBooking(booking));
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof SlotTakenError) {
      return Response.json({ error: "Sorry, that time was just booked" }, { status: 409 });
    }
    throw e;
  }
}
