import { describe, expect, it } from "vitest";
import {
  answerCurrent,
  createSession,
  currentItem,
  isSessionDone,
  RELEARN_GAP,
  sessionAccuracyPercent,
} from "@/features/study/session-queue";

interface TestCard {
  wordId: string;
  word: string;
}

function makeCards(n: number): TestCard[] {
  return Array.from({ length: n }, (_, i) => ({ wordId: `w${i}`, word: `word${i}` }));
}

describe("session queue", () => {
  it("starts with every card on its first attempt", () => {
    const state = createSession(makeCards(3));
    expect(state.queue).toHaveLength(3);
    expect(state.queue.every((item) => item.firstAttempt)).toBe(true);
    expect(state.stats.total).toBe(3);
    expect(isSessionDone(state)).toBe(false);
  });

  it("completes a card on GOOD and submits it to the server", () => {
    const outcome = answerCurrent(createSession(makeCards(2)), "GOOD");
    expect(outcome.submit).toBe(true);
    expect(outcome.answered?.wordId).toBe("w0");
    expect(outcome.state.queue).toHaveLength(1);
    expect(outcome.state.stats.good).toBe(1);
    expect(outcome.state.stats.completed).toBe(1);
  });

  it("completes a card on HARD and counts it separately", () => {
    const outcome = answerCurrent(createSession(makeCards(2)), "HARD");
    expect(outcome.submit).toBe(true);
    expect(outcome.state.stats.hard).toBe(1);
    expect(outcome.state.queue).toHaveLength(1);
  });

  it("re-queues a card on AGAIN a few positions later without completing it", () => {
    const outcome = answerCurrent(createSession(makeCards(6)), "AGAIN");
    expect(outcome.submit).toBe(true);
    expect(outcome.state.stats.again).toBe(1);
    expect(outcome.state.stats.completed).toBe(0);
    expect(outcome.state.queue).toHaveLength(6);

    const requeued = outcome.state.queue[RELEARN_GAP];
    expect(requeued?.card.wordId).toBe("w0");
    expect(requeued?.firstAttempt).toBe(false);
    expect(requeued?.turn).toBe(1);
  });

  it("puts the card at the end when fewer cards remain than the relearn gap", () => {
    const outcome = answerCurrent(createSession(makeCards(2)), "AGAIN");
    expect(outcome.state.queue.map((item) => item.card.wordId)).toEqual(["w1", "w0"]);
  });

  it("keeps showing a lone failed card until it is answered correctly", () => {
    const first = answerCurrent(createSession(makeCards(1)), "AGAIN");
    expect(isSessionDone(first.state)).toBe(false);
    expect(currentItem(first.state)?.card.wordId).toBe("w0");
  });

  it("does not submit relearn answers or change first-attempt stats", () => {
    const failed = answerCurrent(createSession(makeCards(1)), "AGAIN");
    const relearned = answerCurrent(failed.state, "GOOD");
    expect(relearned.submit).toBe(false);
    expect(relearned.state.stats.good).toBe(0);
    expect(relearned.state.stats.again).toBe(1);
    expect(relearned.state.stats.completed).toBe(1);
    expect(isSessionDone(relearned.state)).toBe(true);
  });

  it("can fail the same card several times before completing it", () => {
    let state = createSession(makeCards(1));
    state = answerCurrent(state, "AGAIN").state;
    state = answerCurrent(state, "AGAIN").state;
    expect(state.queue[0]?.turn).toBe(2);
    state = answerCurrent(state, "HARD").state;
    expect(isSessionDone(state)).toBe(true);
    expect(state.stats.again).toBe(1);
  });

  it("records struggled words only once, on the first attempt", () => {
    let state = createSession(makeCards(1));
    state = answerCurrent(state, "AGAIN").state;
    state = answerCurrent(state, "AGAIN").state;
    expect(state.stats.struggled).toEqual(["word0"]);
  });

  it("is a no-op when the queue is already empty", () => {
    const empty = createSession<TestCard>([]);
    const outcome = answerCurrent(empty, "GOOD");
    expect(outcome.submit).toBe(false);
    expect(outcome.answered).toBe(null);
    expect(outcome.state).toBe(empty);
  });

  it("does not mutate the previous state", () => {
    const state = createSession(makeCards(3));
    answerCurrent(state, "AGAIN");
    expect(state.queue).toHaveLength(3);
    expect(state.stats.again).toBe(0);
  });

  it("computes accuracy from first attempts only", () => {
    let state = createSession(makeCards(4));
    state = answerCurrent(state, "GOOD").state;
    state = answerCurrent(state, "HARD").state;
    state = answerCurrent(state, "AGAIN").state;
    state = answerCurrent(state, "GOOD").state;
    expect(sessionAccuracyPercent(state.stats)).toBe(75);
    expect(sessionAccuracyPercent(createSession<TestCard>([]).stats)).toBe(0);
  });
});
