import { describe, it, expect } from "vitest";
import { monthCells, monthOf, shiftMonth } from "./calendarMonth";

describe("monthCells", () => {
  it("pads leading blanks up to the first weekday, then lists every day", () => {
    // 2026-02-01 is a Sunday (no blanks); February 2026 has 28 days.
    expect(monthCells({ year: 2026, month: 1 })).toEqual(
      Array.from({ length: 28 }, (_, i) => i + 1),
    );
    // 2026-07-01 is a Wednesday -> three leading blanks, 31 days.
    const july = monthCells({ year: 2026, month: 6 });
    expect(july.slice(0, 4)).toEqual([null, null, null, 1]);
    expect(july).toHaveLength(3 + 31);
  });
});

describe("shiftMonth", () => {
  it("moves within a year", () => {
    expect(shiftMonth({ year: 2026, month: 5 }, 1)).toEqual({ year: 2026, month: 6 });
  });
  it("wraps forward and backward across years", () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth({ year: 2026, month: 0 }, -13)).toEqual({ year: 2024, month: 11 });
  });
});

describe("monthOf", () => {
  it("takes the local year and 0-indexed month", () => {
    expect(monthOf(new Date(2026, 8, 30, 23, 59))).toEqual({ year: 2026, month: 8 });
  });
});
