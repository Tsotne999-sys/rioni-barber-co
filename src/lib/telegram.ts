// Sends booking notifications to barbers on Telegram.
//
// Env vars (set in Vercel):
//   TELEGRAM_BOT_TOKEN      token from @BotFather
//   TELEGRAM_CHAT_GIORGI    chat id for each barber: TELEGRAM_CHAT_<BARBER ID IN CAPS>
//   TELEGRAM_CHAT_LUKA
//   TELEGRAM_CHAT_NIKA
//   TELEGRAM_CHAT_OWNER     optional: gets every booking (shop owner)
//
// If a variable is missing, that message is simply skipped.
// A failed notification never breaks a booking.
import { getBarber, getService } from "./data";
import type { BookingRow } from "./db";
import { dayMonth, weekdayName } from "./i18n";

const escape = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

function chatIdsFor(barberId: string): string[] {
  const ids = [process.env[`TELEGRAM_CHAT_${barberId.toUpperCase()}`], process.env.TELEGRAM_CHAT_OWNER];
  return [...new Set(ids.filter((x): x is string => !!x))];
}

async function send(chatId: string, html: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: "HTML" }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) console.error("Telegram error", res.status, await res.text());
}

function describe(b: Omit<BookingRow, "id" | "created_at">) {
  const service = getService(b.service_id);
  const barber = getBarber(b.barber_id);
  const d = new Date(b.date + "T00:00:00");
  return [
    `👤 ${escape(b.name)} · <a href="tel:${b.phone.replace(/\s/g, "")}">${escape(b.phone)}</a>`,
    `💈 ${service?.name.ka ?? b.service_id} (${b.duration} წთ)`,
    `📅 ${weekdayName(d, "ka")}, ${dayMonth(d, "ka")} · <b>${b.start_time}</b>`,
    `✂️ ${barber?.name.ka ?? b.barber_id}`,
  ].join("\n");
}

async function notify(barberId: string, html: string) {
  await Promise.allSettled(chatIdsFor(barberId).map((id) => send(id, html)));
}

export const notifyNewBooking = (b: Omit<BookingRow, "id" | "created_at">) =>
  notify(b.barber_id, `🆕 <b>ახალი ჯავშანი!</b>\n\n${describe(b)}`);

export const notifyCancelled = (b: BookingRow) =>
  notify(b.barber_id, `❌ <b>ჯავშანი გაუქმდა</b>\n\n${describe(b)}`);
