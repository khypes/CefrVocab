import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { isDevAuthBypassEnabled } from "@/shared/lib/env";
import { AppError, handleApiError } from "@/shared/lib/errors";

describe("isDevAuthBypassEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("never enables bypass in production even when DEV_AUTH_BYPASS is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DEV_AUTH_BYPASS", "true");
    expect(isDevAuthBypassEnabled()).toBe(false);
  });

  it("enables bypass in development only when explicitly set to true", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DEV_AUTH_BYPASS", "true");
    expect(isDevAuthBypassEnabled()).toBe(true);

    vi.stubEnv("DEV_AUTH_BYPASS", "false");
    expect(isDevAuthBypassEnabled()).toBe(false);
  });
});

describe("handleApiError", () => {
  it("formats AppError cleanly with its statusCode", async () => {
    const err = new AppError({
      code: "FORBIDDEN",
      statusCode: 403,
      userMessage: "Ruxsat yo'q",
    });

    const res = handleApiError(err);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({
      ok: false,
      error: {
        code: "FORBIDDEN",
        message: "Ruxsat yo'q",
      },
    });
  });

  it("formats ZodError as 400 VALIDATION_ERROR", async () => {
    const schema = z.object({ telegramId: z.string().regex(/^\d+$/) });
    const parsed = schema.safeParse({ telegramId: "abc" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const res = handleApiError(parsed.error);
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("hides internal details for unexpected errors", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = handleApiError(new Error("Sensitive DB connection string leak"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.message).not.toContain("Sensitive");
    spy.mockRestore();
  });
});
