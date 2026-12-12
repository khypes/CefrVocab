import { describe, expect, it } from "vitest";
import {
  applyStudyDay,
  clampUtcOffsetMin,
  dayNumberToStoredDate,
  localDayNumber,
  MAX_STREAK_FREEZES,
  startOfLocalDay,
  storedDateToDayNumber,
  type StreakState,
} from "@/features/srs/streak";

function state(overrides: Partial<StreakState> = {}): StreakState {
  return { current: 0, longest: 0, freezes: 1, lastStudyDay: null, ...overrides };
}

describe("local day helpers", () => {
  it("assigns the same UTC instant to different local days depending on the offset", () => {
    // 2026-03-10 22:00 UTC is already March 11th in Tashkent (UTC+5).
    const instant = new Date("2026-03-10T22:00:00.000Z");
    const utcDay = localDayNumber(instant, 0);
    const tashkentDay = localDayNumber(instant, 300);
    expect(tashkentDay).toBe(utcDay + 1);
  });

  it("startOfLocalDay is the exact UTC instant of local midnight", () => {
    const instant = new Date("2026-03-10T22:00:00.000Z");
    const day = localDayNumber(instant, 300);
    expect(startOfLocalDay(day, 300).toISOString()).toBe("2026-03-10T19:00:00.000Z");
  });

  it("round-trips the stored date representation", () => {
    expect(storedDateToDayNumber(dayNumberToStoredDate(20000))).toBe(20000);
    expect(storedDateToDayNumber(null)).toBe(null);
  });

  it("clamps unreasonable offsets", () => {
    expect(clampUtcOffsetMin(300)).toBe(300);
    expect(clampUtcOffsetMin(99999)).toBe(840);
    expect(clampUtcOffsetMin(-99999)).toBe(-840);
    expect(clampUtcOffsetMin(Number.NaN)).toBe(0);
  });
});

describe("applyStudyDay", () => {
  it("starts a streak on the very first study day", () => {
    const result = applyStudyDay(state(), 100);
    expect(result.current).toBe(1);
    expect(result.longest).toBe(1);
    expect(result.lastStudyDay).toBe(100);
    expect(result.changed).toBe(true);
  });

  it("does not change anything when studying twice on the same day", () => {
    const result = applyStudyDay(state({ current: 4, longest: 4, lastStudyDay: 100 }), 100);
    expect(result.changed).toBe(false);
    expect(result.current).toBe(4);
  });

  it("increments on consecutive days and tracks the longest streak", () => {
    const result = applyStudyDay(state({ current: 4, longest: 4, lastStudyDay: 100 }), 101);
    expect(result.current).toBe(5);
    expect(result.longest).toBe(5);
  });

  it("spends a freeze to cover exactly one missed day", () => {
    const result = applyStudyDay(
      state({ current: 4, longest: 9, freezes: 1, lastStudyDay: 100 }),
      102,
    );
    expect(result.current).toBe(5);
    expect(result.freezes).toBe(0);
    expect(result.usedFreeze).toBe(true);
    expect(result.wasReset).toBe(false);
    expect(result.longest).toBe(9);
  });

  it("resets the streak when a day is missed and there is no freeze", () => {
    const result = applyStudyDay(
      state({ current: 6, longest: 6, freezes: 0, lastStudyDay: 100 }),
      102,
    );
    expect(result.current).toBe(1);
    expect(result.wasReset).toBe(true);
    expect(result.longest).toBe(6);
  });

  it("resets when more than one day is missed even with freezes available", () => {
    const result = applyStudyDay(
      state({ current: 6, longest: 6, freezes: 2, lastStudyDay: 100 }),
      103,
    );
    expect(result.current).toBe(1);
    expect(result.freezes).toBe(2);
    expect(result.wasReset).toBe(true);
  });

  it("awards a freeze every 7 days, up to the maximum", () => {
    const earned = applyStudyDay(
      state({ current: 6, longest: 6, freezes: 0, lastStudyDay: 100 }),
      101,
    );
    expect(earned.current).toBe(7);
    expect(earned.freezes).toBe(1);
    expect(earned.earnedFreeze).toBe(true);

    const capped = applyStudyDay(
      state({ current: 6, longest: 6, freezes: MAX_STREAK_FREEZES, lastStudyDay: 100 }),
      101,
    );
    expect(capped.freezes).toBe(MAX_STREAK_FREEZES);
    expect(capped.earnedFreeze).toBe(false);
  });

  it("ignores a study day that is earlier than the last one (clock skew)", () => {
    const result = applyStudyDay(state({ current: 3, longest: 3, lastStudyDay: 100 }), 99);
    expect(result.changed).toBe(false);
    expect(result.current).toBe(3);
  });
});
