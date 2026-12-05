// Sends booking notifications to barbers by email, WhatsApp and/or Telegram.
// Each channel is optional: if its env vars are missing, it's skipped.
// A failed notification never breaks a booking.
//
// Email (via Resend, free tier):
//   RESEND_API_KEY          key from resend.com
//   EMAIL_GIORGI            barber's email (also EMAIL_LUKA, EMAIL_NIKA, EMAIL_OWNER)
//   EMAIL_FROM              optional, needs a verified domain in Resend
//
// WhatsApp (via CallMeBot, free, for personal numbers):
//   WHATSAPP_PHONE_GIORGI   barber's number, e.g. +995555123456
//   WHATSAPP_KEY_GIORGI     API key CallMeBot sends to that number
//   ...same for LUKA, NIKA, and OWNER (owner gets every booking)
//
// Telegram:
//   TELEGRAM_BOT_TOKEN      token from @BotFather
//   TELEGRAM_CHAT_GIORGI    chat id for each barber (and TELEGRAM_CHAT_OWNER)
import { getBarber, getService } from "./data";
import type { BookingRow } from "./db";
import { dayMonth, weekdayName } from "./i18n";

type Booking = Omit<BookingRow, "id" | "created_at">;
type Message = { title: string; booking: Booking };

const env = (name: string) => process.env[name]?.trim() || undefined;

/** Barber's own id plus the shop owner, who gets everything. */
const recipients = (barberId: string) => [barberId.toUpperCase(), "OWNER"];

function lines(b: Booking) {
  const service = getService(b.service_id);
  const barber = getBarber(b.barber_id);
  const d = new Date(b.date + "T00:00:00");
  return {
    client: `👤 ${b.name} · ${b.phone}`,
    service: `💈 ${service?.name.ka ?? b.service_id} (${b.duration} წთ)`,
    when: `📅 ${weekdayName(d, "ka")}, ${dayMonth(d, "ka")} · ${b.start_time}`,
    barber: `✂️ ${barber?.name.ka ?? b.barber_id}`,
  };
}

// ---------- WhatsApp ----------
async function sendWhatsApp(who: string, { title, booking }: Message) {
  const phone = env(`WHATSAPP_PHONE_${who}`);
  const key = env(`WHATSAPP_KEY_${who}`);
  if (!phone || !key) return;
  const l = lines(booking);
  const text = `*${title}*\n\n${l.client}\n${l.service}\n${l.when}\n${l.barber}`; // *bold* in WhatsApp
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.search = new URLSearchParams({ phone, text, apikey: key }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  // CallMeBot answers 200 even on errors and puts the reason in the body, so log it.
  const body = (await res.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const ok = res.ok && /queued|sent/i.test(body);
  // Log only the outcome, not the message (it contains customer details).
  const reason = body.match(/APIKey is invalid|queued|sent|[^.]*error[^.]*/i)?.[0] ?? "unknown response";
  console[ok ? "log" : "error"](`WhatsApp ${ok ? "sent" : "error"}`, who, res.status, reason);
}

// ---------- Email (Resend) ----------
async function sendEmail(who: string, { title, booking }: Message) {
  const key = env("RESEND_API_KEY");
  const to = env(`EMAIL_${who}`);
  if (!key || !to) return;
  const l = lines(booking);
  // Without a verified domain, Resend only allows onboarding@resend.dev as sender,
  // and only to the email address you signed up with.
  const from = env("EMAIL_FROM") ?? "Rioni Barber Co. <onboarding@resend.dev>";
  const rows = [l.client, l.service, l.when, l.barber]
    .map((x) => `<p style="margin:6px 0;font-size:16px">${escapeHtml(x)}</p>`)
    .join("");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `${title} ${l.when.replace("📅 ", "")}`,
      text: `${title}\n\n${l.client}\n${l.service}\n${l.when}\n${l.barber}`,
      html: `<div style="font-family:sans-serif"><h2 style="margin:0 0 12px">${title}</h2>${rows}</div>`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const body = await res.text();
  console[res.ok ? "log" : "error"](`Email ${res.ok ? "sent" : "error"}`, who, res.status, res.ok ? "" : body.slice(0, 300));
}

// ---------- Telegram ----------
const escapeHtml = (s: string) =>
  s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

async function sendTelegram(who: string, { title, booking }: Message) {
  const token = env("TELEGRAM_BOT_TOKEN");
  const chatId = env(`TELEGRAM_CHAT_${who}`);
  if (!token || !chatId) return;
  const l = lines(booking);
  const text = [`<b>${title}</b>`, "", escapeHtml(l.client), l.service, l.when, l.barber].join("\n");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) console.error("Telegram error", who, res.status);
}

// ---------- Public API ----------
async function notify(msg: Message) {
  const jobs = recipients(msg.booking.barber_id).flatMap((who) => [
    sendEmail(who, msg),
    sendWhatsApp(who, msg),
    sendTelegram(who, msg),
  ]);
  const results = await Promise.allSettled(jobs);
  for (const r of results) if (r.status === "rejected") console.error("Notify failed", r.reason);
}

export const notifyNewBooking = (booking: Booking) => notify({ title: "🆕 ახალი ჯავშანი!", booking });
export const notifyCancelled = (booking: BookingRow) => notify({ title: "❌ ჯავშანი გაუქმდა", booking });
