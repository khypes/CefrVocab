function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

function optional(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

export const config = {
  botToken: required("TELEGRAM_BOT_TOKEN"),
  /** Ixtiyoriy: o'rnatilsa, /start da veb-ilovaga havola tugmasi ham chiqadi. */
  appUrl: optional("NEXT_PUBLIC_APP_URL")?.replace(/\/+$/, ""),
  superAdminTelegramId: optional("SUPER_ADMIN_TELEGRAM_ID"),
  /** O'quvchilar vaqt mintaqasi (Toshkent = UTC+5 = 300 daqiqa): streak va "bugun" hisobi uchun. */
  utcOffsetMin: Number(optional("BOT_UTC_OFFSET_MIN") ?? 300),
  /** Sending pace: Telegram allows ~30 messages/second overall. */
  sendDelayMs: Number(optional("REMINDER_SEND_DELAY_MS") ?? 50),
  elevenLabsApiKey: optional("ELEVENLABS_API_KEY"),
  elevenLabsVoiceId: optional("ELEVENLABS_VOICE_ID") ?? "Xb7hH8MSUJpSbSDYk0k2",
  elevenLabsModelId: optional("ELEVENLABS_MODEL_ID") ?? "eleven_flash_v2_5",
};
