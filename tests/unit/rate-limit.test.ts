import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimitStore } from "@/shared/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within quota and blocks overflow", () => {
    const config = { windowMs: 60_000, maxRequests: 3 };
    const t0 = 1_000_000;

    expect(checkRateLimit("admin:1.2.3.4", config, t0).allowed).toBe(true);
    expect(checkRateLimit("admin:1.2.3.4", config, t0 + 10).allowed).toBe(true);
    const third = checkRateLimit("admin:1.2.3.4", config, t0 + 20);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);

    const fourth = checkRateLimit("admin:1.2.3.4", config, t0 + 30);
    expect(fourth.allowed).toBe(false);
    expect(fourth.remaining).toBe(0);
  });

  it("resets window after expiration", () => {
    const config = { windowMs: 10_000, maxRequests: 1 };
    const t0 = 1_000_000;

    expect(checkRateLimit("app:1.2.3.4", config, t0).allowed).toBe(true);
    expect(checkRateLimit("app:1.2.3.4", config, t0 + 5_000).allowed).toBe(false);
    expect(checkRateLimit("app:1.2.3.4", config, t0 + 10_001).allowed).toBe(true);
  });

  it("isolates buckets per key", () => {
    const config = { windowMs: 60_000, maxRequests: 1 };
    const t0 = 1_000_000;

    expect(checkRateLimit("admin:10.0.0.1", config, t0).allowed).toBe(true);
    expect(checkRateLimit("admin:10.0.0.1", config, t0).allowed).toBe(false);
    expect(checkRateLimit("admin:10.0.0.2", config, t0).allowed).toBe(true);
  });
});
