import { describe, expect, it } from "vitest";
import {
  PASS_RATIO,
  computePlacement,
  emptyTally,
  levelStudyOrder,
  shuffle,
} from "@/features/placement/placement";

function tally(a1: number, a2: number, b1: number, b2: number) {
  const t = emptyTally();
  t.A1 = { correct: a1, total: 5 };
  t.A2 = { correct: a2, total: 5 };
  t.B1 = { correct: b1, total: 5 };
  t.B2 = { correct: b2, total: 5 };
  return t;
}

describe("computePlacement", () => {
  it("places a beginner at A1 when even A1 is not passed", () => {
    expect(computePlacement(tally(1, 0, 0, 0)).level).toBe("A1");
  });

  it("places at the highest consecutively passed level", () => {
    expect(computePlacement(tally(5, 4, 2, 5)).level).toBe("A2");
    expect(computePlacement(tally(5, 5, 3, 1)).level).toBe("B1");
  });

  it("reaches B2 only when every level is passed", () => {
    expect(computePlacement(tally(5, 5, 4, 3)).level).toBe("B2");
    expect(computePlacement(tally(5, 2, 5, 5)).level).toBe("A1");
  });

  it("uses the pass ratio as an inclusive threshold", () => {
    expect(3 / 5).toBeGreaterThanOrEqual(PASS_RATIO);
    expect(computePlacement(tally(3, 0, 0, 0)).level).toBe("A1");
    expect(computePlacement(tally(3, 3, 0, 0)).level).toBe("A2");
    expect(computePlacement(tally(2, 0, 0, 0)).level).toBe("A1");
  });

  it("treats a level without questions as not passed and sums the score", () => {
    const t = emptyTally();
    t.A1 = { correct: 5, total: 5 };
    t.B1 = { correct: 5, total: 5 };
    const result = computePlacement(t);
    expect(result.level).toBe("A1");
    expect(result.score).toBe(10);
    expect(result.total).toBe(10);
  });
});

describe("levelStudyOrder", () => {
  it("starts at the user's level, then goes up, then down", () => {
    expect(levelStudyOrder("B1")).toEqual(["B1", "B2", "C1", "A2", "A1"]);
    expect(levelStudyOrder("A1")).toEqual(["A1", "A2", "B1", "B2", "C1"]);
  });

  it("falls back to the natural order without a placement", () => {
    expect(levelStudyOrder(null)).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    expect(levelStudyOrder("Z9")).toEqual(["A1", "A2", "B1", "B2", "C1"]);
  });
});

describe("shuffle", () => {
  it("keeps all items and does not mutate the input", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffle(input, () => 0.3);
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
