import { describe, expect, it } from "vitest";
import {
  applySm2,
  createInitialSm2State,
  GRADE_QUALITY,
  INITIAL_EASE_FACTOR,
  LEECH_LAPSE_THRESHOLD,
  MAX_INTERVAL_DAYS,
  MIN_EASE_FACTOR,
  nextEaseFactor,
  type ReviewGrade,
  type Sm2State,
} from "@/features/srs/sm2";

const NOW = new Date("2026-01-01T00:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

function review(state: Sm2State, grades: ReviewGrade[]): Sm2State & { isLeech: boolean } {
  let current: Sm2State = state;
  let isLeech = false;
  for (const grade of grades) {
    const result = applySm2(current, grade, NOW);
    current = {
      repetitions: result.repetitions,
      intervalDays: result.intervalDays,
      easeFactor: result.easeFactor,
      lapses: result.lapses,
    };
    isLeech = result.isLeech;
  }
  return { ...current, isLeech };
}

describe("applySm2", () => {
  it("maps the three buttons to SM-2 quality 1 / 3 / 5", () => {
    expect(GRADE_QUALITY.AGAIN).toBe(1);
    expect(GRADE_QUALITY.HARD).toBe(3);
    expect(GRADE_QUALITY.GOOD).toBe(5);
  });

  it("first correct answer schedules the word for tomorrow", () => {
    const result = applySm2(createInitialSm2State(), "GOOD", NOW);
    expect(result.repetitions).toBe(1);
    expect(result.intervalDays).toBe(1);
    expect(result.isCorrect).toBe(true);
    expect(result.previousInterval).toBe(0);
    expect(result.nextReviewAt.getTime()).toBe(NOW.getTime() + DAY_MS);
  });

  it("second consecutive correct answer jumps to 6 days", () => {
    const state = review(createInitialSm2State(), ["GOOD", "GOOD"]);
    expect(state.repetitions).toBe(2);
    expect(state.intervalDays).toBe(6);
  });

  it("third correct answer multiplies the previous interval by the ease factor", () => {
    // EF after two GOOD answers: 2.5 -> 2.6 -> 2.7. Interval uses the EF *before* the update (2.7).
    const state = review(createInitialSm2State(), ["GOOD", "GOOD", "GOOD"]);
    expect(state.repetitions).toBe(3);
    expect(state.intervalDays).toBe(Math.round(6 * 2.7));
  });

  it("GOOD raises the ease factor by 0.1", () => {
    const result = applySm2(createInitialSm2State(), "GOOD", NOW);
    expect(result.easeFactor).toBeCloseTo(INITIAL_EASE_FACTOR + 0.1, 5);
  });

  it("HARD lowers the ease factor by 0.14 but still counts as correct", () => {
    const result = applySm2(createInitialSm2State(), "HARD", NOW);
    expect(result.isCorrect).toBe(true);
    expect(result.repetitions).toBe(1);
    expect(result.easeFactor).toBeCloseTo(INITIAL_EASE_FACTOR - 0.14, 5);
  });

  it("AGAIN resets repetitions, schedules 1 day, adds a lapse and keeps the ease factor", () => {
    const learned = review(createInitialSm2State(), ["GOOD", "GOOD", "GOOD"]);
    const result = applySm2(learned, "AGAIN", NOW);
    expect(result.isCorrect).toBe(false);
    expect(result.repetitions).toBe(0);
    expect(result.intervalDays).toBe(1);
    expect(result.lapses).toBe(1);
    expect(result.easeFactor).toBe(learned.easeFactor);
    expect(result.previousInterval).toBe(learned.intervalDays);
    expect(result.nextReviewAt.getTime()).toBe(NOW.getTime() + DAY_MS);
  });

  it("restarts the interval ladder (1 -> 6 -> ...) after a lapse", () => {
    const state = review(createInitialSm2State(), [
      "GOOD",
      "GOOD",
      "GOOD",
      "AGAIN",
      "GOOD",
      "GOOD",
    ]);
    expect(state.repetitions).toBe(2);
    expect(state.intervalDays).toBe(6);
  });

  it("never lets the ease factor drop below 1.3", () => {
    const grades: ReviewGrade[] = Array.from({ length: 30 }, () => "HARD");
    const state = review(createInitialSm2State(), grades);
    expect(state.easeFactor).toBe(MIN_EASE_FACTOR);
    expect(nextEaseFactor(MIN_EASE_FACTOR, 3)).toBe(MIN_EASE_FACTOR);
  });

  it("caps the interval at the configured maximum", () => {
    const grades: ReviewGrade[] = Array.from({ length: 20 }, () => "GOOD");
    const state = review(createInitialSm2State(), grades);
    expect(state.intervalDays).toBe(MAX_INTERVAL_DAYS);
  });

  it("always grows the interval by at least one day on a correct review", () => {
    const state: Sm2State = {
      repetitions: 5,
      intervalDays: 10,
      easeFactor: MIN_EASE_FACTOR,
      lapses: 0,
    };
    const result = applySm2(state, "HARD", NOW);
    expect(result.intervalDays).toBeGreaterThanOrEqual(11);
  });

  it("flags a word as leech after the lapse threshold", () => {
    const grades: ReviewGrade[] = Array.from({ length: LEECH_LAPSE_THRESHOLD - 1 }, () => "AGAIN");
    const beforeThreshold = review(createInitialSm2State(), grades);
    expect(beforeThreshold.isLeech).toBe(false);

    const atThreshold = review(createInitialSm2State(), [...grades, "AGAIN"]);
    expect(atThreshold.lapses).toBe(LEECH_LAPSE_THRESHOLD);
    expect(atThreshold.isLeech).toBe(true);
  });

  it("recovers from leech status after four consecutive correct answers", () => {
    const leech = review(
      createInitialSm2State(),
      Array.from({ length: LEECH_LAPSE_THRESHOLD }, () => "AGAIN" as ReviewGrade),
    );
    expect(leech.isLeech).toBe(true);

    const stillLeech = review(leech, ["GOOD", "GOOD", "GOOD"]);
    expect(stillLeech.isLeech).toBe(true);

    const recovered = review(leech, ["GOOD", "GOOD", "GOOD", "GOOD"]);
    expect(recovered.isLeech).toBe(false);
  });

  it("does not mutate the input state", () => {
    const state: Sm2State = { repetitions: 2, intervalDays: 6, easeFactor: 2.5, lapses: 1 };
    const snapshot = { ...state };
    applySm2(state, "GOOD", NOW);
    expect(state).toEqual(snapshot);
  });
});
