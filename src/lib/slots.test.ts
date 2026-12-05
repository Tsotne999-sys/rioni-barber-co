import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blocksFor, freeStartTimes, toMinutes, toTime } from "./slots";

// The shop is in Tbilisi (UTC+4). We freeze "now" so tests don't depend on the real clock.
// Monday 7 Dec 2026, 10:00 in Tbilisi = 06:00 UTC.
const MONDAY_10AM = new Date("2026-12-07T06:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(MONDAY_10AM);
});
afterEach(() => vi.useRealTimers());

const NEXT_MONDAY = "2026-12-14";

describe("time helpers", () => {
  it("converts between HH:MM and minutes", () => {
    expect(toMinutes("10:30")).toBe(630);
    expect(toTime(630)).toBe("10:30");
    expect(toTime(toMinutes("09:05"))).toBe("09:05");
  });

  it("splits a booking into 30-minute blocks", () => {
    expect(blocksFor("10:00", 30)).toEqual(["10:00"]);
    expect(blocksFor("10:00", 60)).toEqual(["10:00", "10:30"]);
    expect(blocksFor("19:30", 30)).toEqual(["19:30"]);
  });
});

describe("freeStartTimes", () => {
  it("offers every half hour from opening until the last slot that fits", () => {
    const times = freeStartTimes(NEXT_MONDAY, 30, new Set());
    expect(times[0]).toBe("10:00");
    expect(times.at(-1)).toBe("19:30"); // a 30-min cut at 19:30 ends exactly at closing
    expect(times).toHaveLength(20);
  });

  it("does not let a long service run past closing time", () => {
    const times = freeStartTimes(NEXT_MONDAY, 60, new Set());
    expect(times.at(-1)).toBe("19:00");
    expect(times).not.toContain("19:30");
  });

  it("hides taken times", () => {
    const times = freeStartTimes(NEXT_MONDAY, 30, new Set(["11:00"]));
    expect(times).not.toContain("11:00");
    expect(times).toContain("10:30");
    expect(times).toContain("11:30");
  });

  it("hides start times whose service would overlap a taken block", () => {
    // 60 minutes from 10:30 would need 10:30 AND 11:00, but 11:00 is taken.
    const times = freeStartTimes(NEXT_MONDAY, 60, new Set(["11:00"]));
    expect(times).not.toContain("10:30");
    expect(times).not.toContain("11:00");
    expect(times).toContain("10:00"); // 10:00 + 10:30 are both free
    expect(times).toContain("11:30");
  });

  it("returns nothing on Sundays (closed)", () => {
    expect(freeStartTimes("2026-12-13", 30, new Set())).toEqual([]);
  });

  it("returns nothing for days in the past", () => {
    expect(freeStartTimes("2026-12-05", 30, new Set())).toEqual([]);
  });

  it("returns nothing for invalid dates", () => {
    expect(freeStartTimes("not-a-date", 30, new Set())).toEqual([]);
    expect(freeStartTimes("2026-13-45", 30, new Set())).toEqual([]);
  });

  it("only offers times later than now for today", () => {
    vi.setSystemTime(new Date("2026-12-07T08:10:00Z")); // 12:10 in Tbilisi
    const times = freeStartTimes("2026-12-07", 30, new Set());
    expect(times[0]).toBe("12:30");
    expect(times).not.toContain("12:00");
  });

  it("uses Tbilisi time, not the server's time zone", () => {
    // 21:00 UTC on Sunday is already 01:00 on Monday in Tbilisi.
    vi.setSystemTime(new Date("2026-12-06T21:00:00Z"));
    expect(freeStartTimes("2026-12-07", 30, new Set())[0]).toBe("10:00");
  });
});
