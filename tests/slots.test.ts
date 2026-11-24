import { describe, expect, it } from "vitest";

import {
  formatDateLong,
  freeSlots,
  isClinicDay,
  isPast,
  nextClinicDayISO,
  slotLabels,
  todayISO,
} from "@/lib/slots";

describe("slotLabels", () => {
  it("has 16 half-hour slots from 09:00 to 16:30", () => {
    const slots = slotLabels();
    expect(slots).toHaveLength(16);
    expect(slots[0]).toBe("09:00");
    expect(slots[1]).toBe("09:30");
    expect(slots[slots.length - 1]).toBe("16:30");
  });
});

describe("freeSlots", () => {
  it("removes booked slots", () => {
    const free = freeSlots(["09:00", "12:30"]);
    expect(free).toHaveLength(14);
    expect(free).not.toContain("09:00");
    expect(free).not.toContain("12:30");
    expect(free).toContain("10:00");
  });
});

describe("isClinicDay", () => {
  it("is open Sunday to Thursday only", () => {
    for (let day = 1; day <= 7; day += 1) {
      const iso = `2026-12-${String(day).padStart(2, "0")}`;
      const weekday = new Date(2026, 11, day).getDay();
      expect(isClinicDay(iso)).toBe(weekday <= 4);
    }
  });
});

describe("nextClinicDayISO", () => {
  it("never returns a Friday or Saturday", () => {
    for (let day = 1; day <= 7; day += 1) {
      const iso = `2026-12-${String(day).padStart(2, "0")}`;
      const next = nextClinicDayISO(iso);
      const weekday = new Date(next).getDay();
      expect(weekday).toBeLessThanOrEqual(4);
      expect(new Date(next).getTime()).toBeGreaterThanOrEqual(new Date(iso).getTime());
    }
  });
});

describe("isPast (Asia/Riyadh, UTC+3)", () => {
  it("detects past slots", () => {
    // 10:30 in Riyadh is 07:30 UTC.
    expect(isPast("2026-12-07", "10:30", new Date("2026-12-07T08:00:00Z"))).toBe(true);
    expect(isPast("2026-12-07", "10:30", new Date("2026-12-07T07:00:00Z"))).toBe(false);
  });
});

describe("todayISO", () => {
  it("uses the clinic timezone across the UTC day boundary", () => {
    expect(todayISO(new Date("2026-12-07T22:00:00Z"))).toBe("2026-12-08");
  });
});

describe("formatDateLong", () => {
  it("renders a human friendly date", () => {
    expect(formatDateLong("2026-12-07")).toContain("7 Dec 2026");
  });
});
