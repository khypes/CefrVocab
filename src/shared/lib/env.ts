import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1).optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1).optional(),
  TELEGRAM_AUTH_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(86400),
  CRON_SECRET: z.string().min(1).optional(),
  SUPER_ADMIN_TELEGRAM_ID: z.string().regex(/^\d+$/).optional(),
  DEV_AUTH_BYPASS: z.enum(["true", "false"]).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Parses server environment variables safely via Zod.
 * Throws descriptive errors only when a specific required secret is accessed at runtime.
 */
export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse(process.env);
}

/**
 * Returns true ONLY in non-production environments when DEV_AUTH_BYPASS="true".
 * Guarantees production builds never allow dev auth bypass regardless of env flags.
 */
export function isDevAuthBypassEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.DEV_AUTH_BYPASS === "true";
}

/**
 * Retrieves Telegram Bot Token or throws if missing during auth/bot execution.
 */
export function requireTelegramBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  }
  return token;
}
