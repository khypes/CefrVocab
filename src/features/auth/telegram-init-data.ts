import crypto from "node:crypto";
import { z } from "zod";
import { AppError } from "@/shared/lib/errors";

const telegramUserSchema = z.object({
  id: z.number().int().positive(),
  first_name: z.string().min(1),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().url().optional(),
  language_code: z.string().optional(),
});

export type TelegramInitUser = z.infer<typeof telegramUserSchema>;

export interface VerifiedInitData {
  user: TelegramInitUser;
  authDate: number;
  queryId?: string;
}

export interface VerifyInitDataOptions {
  botToken: string;
  maxAgeSeconds?: number;
  nowSeconds?: number;
}

/**
 * Verifies Telegram Mini App initData using HMAC-SHA256 per Telegram's official specification.
 * Validates signature integrity with timing-safe comparison and enforces auth_date expiration.
 */
export function verifyTelegramInitData(
  rawInitData: string,
  options: VerifyInitDataOptions,
): VerifiedInitData {
  if (!rawInitData || !rawInitData.trim()) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram sessiya ma'lumotlari topilmadi",
    });
  }

  const params = new URLSearchParams(rawInitData);
  const hash = params.get("hash");

  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram imzosi noto'g'ri formatda",
    });
  }

  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    if (key !== "hash") {
      pairs.push(`${key}=${value}`);
    }
  }
  pairs.sort((a, b) => a.localeCompare(b));
  const dataCheckString = pairs.join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(options.botToken)
    .digest();

  const computedHashHex = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const expectedBuffer = Buffer.from(computedHashHex, "hex");
  const receivedBuffer = Buffer.from(hash.toLowerCase(), "hex");

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram imzosi tasdiqlanmadi",
    });
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  if (!Number.isInteger(authDate) || authDate <= 0) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram sessiya vaqti noto'g'ri",
    });
  }

  const maxAgeSeconds = options.maxAgeSeconds ?? 86400;
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);

  if (authDate - nowSeconds > 300) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram sessiya vaqti kelajakda ko'rsatilgan",
    });
  }

  if (nowSeconds - authDate > maxAgeSeconds) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram sessiyasi eskirgan. Ilovani qayta oching.",
    });
  }

  const userRaw = params.get("user");
  if (!userRaw) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram foydalanuvchi ma'lumotlari mavjud emas",
    });
  }

  let parsedUserJson: unknown;
  try {
    parsedUserJson = JSON.parse(userRaw);
  } catch {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram foydalanuvchi JSON ma'lumoti buzilgan",
    });
  }

  const userResult = telegramUserSchema.safeParse(parsedUserJson);
  if (!userResult.success) {
    throw new AppError({
      code: "UNAUTHORIZED",
      statusCode: 401,
      userMessage: "Telegram foydalanuvchi maydonlari to'liq emas",
    });
  }

  return {
    user: userResult.data,
    authDate,
    queryId: params.get("query_id") ?? undefined,
  };
}

/**
 * Generates a validly signed Telegram initData query string for automated tests.
 */
export function createSignedTelegramInitData(params: {
  user: TelegramInitUser;
  botToken: string;
  authDate?: number;
  queryId?: string;
}): string {
  const authDate = params.authDate ?? Math.floor(Date.now() / 1000);
  const searchParams = new URLSearchParams();
  searchParams.set("auth_date", String(authDate));
  searchParams.set("user", JSON.stringify(params.user));
  if (params.queryId) {
    searchParams.set("query_id", params.queryId);
  }

  const pairs: string[] = [];
  for (const [key, value] of searchParams.entries()) {
    pairs.push(`${key}=${value}`);
  }
  pairs.sort((a, b) => a.localeCompare(b));
  const dataCheckString = pairs.join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(params.botToken)
    .digest();

  const hash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  searchParams.set("hash", hash);
  return searchParams.toString();
}
