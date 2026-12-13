function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

export const config = {
  botToken: required("TELEGRAM_BOT_TOKEN"),
  appUrl: required("NEXT_PUBLIC_APP_URL").replace(/\/+$/, ""),
  /** Sending pace: Telegram allows ~30 messages/second overall. */
  sendDelayMs: Number(process.env.REMINDER_SEND_DELAY_MS ?? 50),
};
