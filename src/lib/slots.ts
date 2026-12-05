import { SHOP, SLOT_MINUTES } from "./data";

export const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
export const toTime = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** All 30-minute blocks a booking of `duration` starting at `start` occupies. */
export function blocksFor(start: string, duration: number): string[] {
  const s = toMinutes(start);
  const out: string[] = [];
  for (let m = s; m < s + duration; m += SLOT_MINUTES) out.push(toTime(m));
  return out;
}

/** Current date (YYYY-MM-DD) and minutes-since-midnight in the shop's time zone. */
export function shopNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SHOP.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export const isValidDate = (d: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));

export const weekday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay();

/**
 * Start times that are free for a service of `duration` minutes, given the
 * blocks already taken for that barber on that date.
 */
export function freeStartTimes(date: string, duration: number, taken: Set<string>): string[] {
  if (!isValidDate(date) || SHOP.closedWeekdays.includes(weekday(date))) return [];
  const now = shopNow();
  if (date < now.date) return [];

  const open = SHOP.openHour * 60;
  const close = SHOP.closeHour * 60;
  const result: string[] = [];
  for (let m = open; m + duration <= close; m += SLOT_MINUTES) {
    if (date === now.date && m <= now.minutes) continue;
    const blocks = blocksFor(toTime(m), duration);
    if (blocks.every((b) => !taken.has(b))) result.push(toTime(m));
  }
  return result;
}
