import { describe, expect, it } from "vitest";
import { BARBERS, SERVICES, SLOT_MINUTES } from "./data";
import { DICTS, LOCALES } from "./i18n";

// Guards against mistakes when someone edits the shop data later.
describe("shop data", () => {
  it("every service length fits whole 30-minute blocks", () => {
    for (const s of SERVICES) expect(s.duration % SLOT_MINUTES, s.id).toBe(0);
  });

  it("ids are unique", () => {
    expect(new Set(SERVICES.map((s) => s.id)).size).toBe(SERVICES.length);
    expect(new Set(BARBERS.map((b) => b.id)).size).toBe(BARBERS.length);
  });

  it("no barber is called 'owner' (that username is reserved)", () => {
    expect(BARBERS.map((b) => b.id)).not.toContain("owner");
  });

  it("every text exists in every language", () => {
    for (const lang of LOCALES) {
      for (const s of SERVICES) expect(s.name[lang], `${s.id} ${lang}`).toBeTruthy();
      for (const b of BARBERS) expect(b.name[lang], `${b.id} ${lang}`).toBeTruthy();
      for (const [key, value] of Object.entries(DICTS[lang])) {
        // "at" is intentionally empty in Georgian
        if (key !== "at") expect(value, `${lang}.${key}`).toBeTruthy();
      }
    }
  });
});
