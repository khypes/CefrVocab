import { describe, expect, it } from "vitest";
import { createReviewSync, newClientEventId, type SendResult } from "@/features/study/review-sync";
import type { ReviewRequest, ReviewResultPayload } from "@/features/study/types";

function makeRequest(id: string): ReviewRequest {
  return { wordId: `w-${id}`, grade: "GOOD", clientEventId: `evt-${id}-0000`, utcOffsetMin: 300 };
}

const OK_PAYLOAD: ReviewResultPayload = {
  duplicate: false,
  isCorrect: true,
  intervalDays: 1,
  nextReviewAt: "2026-01-02T00:00:00.000Z",
  isLeech: false,
  streak: { current: 1, longest: 1, freezes: 1, usedFreeze: false, earnedFreeze: false },
};

describe("createReviewSync", () => {
  it("sends queued reviews one by one, in order", async () => {
    const sent: string[] = [];
    let concurrent = 0;
    let maxConcurrent = 0;

    const sync = createReviewSync(async (request): Promise<SendResult> => {
      concurrent += 1;
      maxConcurrent = Math.max(maxConcurrent, concurrent);
      await new Promise((resolve) => setTimeout(resolve, 5));
      sent.push(request.wordId);
      concurrent -= 1;
      return { kind: "ok", data: OK_PAYLOAD };
    });

    void sync.enqueue(makeRequest("a"));
    void sync.enqueue(makeRequest("b"));
    await sync.enqueue(makeRequest("c"));
    await sync.flush();

    expect(sent).toEqual(["w-a", "w-b", "w-c"]);
    expect(maxConcurrent).toBe(1);
    expect(sync.pendingCount()).toBe(0);
  });

  it("keeps a review in the queue on a transient failure and retries it later", async () => {
    let attempts = 0;
    const sync = createReviewSync(async (): Promise<SendResult> => {
      attempts += 1;
      return attempts === 1 ? { kind: "retry" } : { kind: "ok", data: OK_PAYLOAD };
    });

    await sync.enqueue(makeRequest("a"));
    expect(sync.pendingCount()).toBe(1);

    const flushed = await sync.flush();
    expect(flushed).toBe(true);
    expect(sync.pendingCount()).toBe(0);
    expect(attempts).toBe(2);
  });

  it("reports an unsuccessful flush while the network is still failing", async () => {
    const sync = createReviewSync(async (): Promise<SendResult> => ({ kind: "retry" }));
    await sync.enqueue(makeRequest("a"));
    expect(await sync.flush()).toBe(false);
    expect(sync.pendingCount()).toBe(1);
  });

  it("drops permanently rejected reviews so they cannot block the queue", async () => {
    const dropped: string[] = [];
    const delivered: string[] = [];
    const sync = createReviewSync(
      async (request): Promise<SendResult> =>
        request.wordId === "w-bad" ? { kind: "drop" } : { kind: "ok", data: OK_PAYLOAD },
      {
        onDropped: (request) => dropped.push(request.wordId),
        onResult: (_result, request) => delivered.push(request.wordId),
      },
    );

    void sync.enqueue(makeRequest("bad"));
    await sync.enqueue(makeRequest("good"));
    await sync.flush();

    expect(dropped).toEqual(["w-bad"]);
    expect(delivered).toEqual(["w-good"]);
    expect(sync.pendingCount()).toBe(0);
  });

  it("does not lose the order when a failed head is retried before later items", async () => {
    const sent: string[] = [];
    let failFirst = true;
    const sync = createReviewSync(async (request): Promise<SendResult> => {
      if (request.wordId === "w-a" && failFirst) {
        failFirst = false;
        return { kind: "retry" };
      }
      sent.push(request.wordId);
      return { kind: "ok", data: OK_PAYLOAD };
    });

    await sync.enqueue(makeRequest("a"));
    await sync.enqueue(makeRequest("b"));
    await sync.flush();

    expect(sent).toEqual(["w-a", "w-b"]);
  });
});

describe("newClientEventId", () => {
  it("produces unique identifiers accepted by the server schema pattern", () => {
    const ids = new Set(Array.from({ length: 50 }, () => newClientEventId()));
    expect(ids.size).toBe(50);
    for (const id of ids) {
      expect(/^[A-Za-z0-9_-]{8,64}$/.test(id)).toBe(true);
    }
  });
});
