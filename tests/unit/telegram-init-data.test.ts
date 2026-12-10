import { describe, expect, it } from "vitest";
import {
  createSignedTelegramInitData,
  verifyTelegramInitData,
} from "@/features/auth/telegram-init-data";
import { AppError } from "@/shared/lib/errors";

const TEST_BOT_TOKEN = "123456789:TEST_BOT_TOKEN_SECRET_XYZ";

describe("verifyTelegramInitData", () => {
  const sampleUser = {
    id: 987654321,
    first_name: "Jasur",
    last_name: "Karimov",
    username: "jasur_dev",
    language_code: "uz",
  };

  it("verifies a validly signed initData payload", () => {
    const now = 1_750_000_000;
    const raw = createSignedTelegramInitData({
      user: sampleUser,
      botToken: TEST_BOT_TOKEN,
      authDate: now - 30,
      queryId: "AAHdF6IQAAAAAN0XohDhrOrc",
    });

    const verified = verifyTelegramInitData(raw, {
      botToken: TEST_BOT_TOKEN,
      maxAgeSeconds: 86400,
      nowSeconds: now,
    });

    expect(verified.user.id).toBe(987654321);
    expect(verified.user.first_name).toBe("Jasur");
    expect(verified.queryId).toBe("AAHdF6IQAAAAAN0XohDhrOrc");
  });

  it("rejects empty initData", () => {
    expect(() =>
      verifyTelegramInitData("", { botToken: TEST_BOT_TOKEN }),
    ).toThrowError(AppError);
  });

  it("rejects tampered user payload", () => {
    const now = 1_750_000_000;
    const raw = createSignedTelegramInitData({
      user: sampleUser,
      botToken: TEST_BOT_TOKEN,
      authDate: now,
    });

    const tampered = raw.replace("Jasur", "Hacker");
    expect(() =>
      verifyTelegramInitData(tampered, {
        botToken: TEST_BOT_TOKEN,
        nowSeconds: now,
      }),
    ).toThrowError(AppError);
  });

  it("rejects signature signed with a different bot token", () => {
    const now = 1_750_000_000;
    const raw = createSignedTelegramInitData({
      user: sampleUser,
      botToken: "999999:OTHER_TOKEN",
      authDate: now,
    });

    expect(() =>
      verifyTelegramInitData(raw, {
        botToken: TEST_BOT_TOKEN,
        nowSeconds: now,
      }),
    ).toThrowError(AppError);
  });

  it("rejects expired auth_date", () => {
    const now = 1_750_000_000;
    const raw = createSignedTelegramInitData({
      user: sampleUser,
      botToken: TEST_BOT_TOKEN,
      authDate: now - 90_000,
    });

    expect(() =>
      verifyTelegramInitData(raw, {
        botToken: TEST_BOT_TOKEN,
        maxAgeSeconds: 86400,
        nowSeconds: now,
      }),
    ).toThrowError(AppError);
  });

  it("rejects auth_date too far in the future", () => {
    const now = 1_750_000_000;
    const raw = createSignedTelegramInitData({
      user: sampleUser,
      botToken: TEST_BOT_TOKEN,
      authDate: now + 600,
    });

    expect(() =>
      verifyTelegramInitData(raw, {
        botToken: TEST_BOT_TOKEN,
        nowSeconds: now,
      }),
    ).toThrowError(AppError);
  });

  it("rejects missing or invalid hash format", () => {
    const params = new URLSearchParams({
      auth_date: "1750000000",
      user: JSON.stringify(sampleUser),
      hash: "not-a-valid-sha256",
    });

    expect(() =>
      verifyTelegramInitData(params.toString(), {
        botToken: TEST_BOT_TOKEN,
        nowSeconds: 1_750_000_000,
      }),
    ).toThrowError(AppError);
  });
});
