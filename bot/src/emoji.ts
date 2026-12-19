import { prisma } from "./db.js";

/** Premium (custom) emoji o'rinlari. Admin har bir o'rin uchun o'z emojisini tanlaydi. */
export const EMOJI_SLOTS = [
  { key: "correct", label: "To'g'ri javob", fallback: "✅" },
  { key: "wrong", label: "Noto'g'ri javob", fallback: "❌" },
  { key: "streak", label: "Streak", fallback: "🔥" },
  { key: "level", label: "Daraja", fallback: "🎓" },
  { key: "test", label: "Daraja testi", fallback: "📊" },
  { key: "done", label: "Reja bajarildi", fallback: "🎉" },
  { key: "book", label: "So'zlar", fallback: "📚" },
  { key: "stats", label: "Statistika", fallback: "📈" },
  { key: "new", label: "Yangi so'z", fallback: "🆕" },
  { key: "repeat", label: "Takrorlash", fallback: "🔁" },
  { key: "hello", label: "Salomlashish", fallback: "👋" },
  { key: "trophy", label: "O'zlashtirilgan", fallback: "🏆" },
  { key: "clock", label: "Takrorlash vaqti", fallback: "⏰" },
  { key: "target", label: "Aniqlik", fallback: "🎯" },
  { key: "settings", label: "Sozlamalar", fallback: "⚙️" },
  { key: "freeze", label: "Freeze", fallback: "❄️" },
  { key: "clap", label: "Qoyil", fallback: "👏" },
  { key: "bell", label: "Eslatma", fallback: "🔔" },
  { key: "brain", label: "Bilim", fallback: "🧠" },
  { key: "rocket", label: "Boshlash", fallback: "🚀" },
  { key: "star", label: "Yulduz", fallback: "⭐" },
  { key: "idea", label: "Maslahat", fallback: "💡" },
] as const;

export type EmojiSlot = (typeof EMOJI_SLOTS)[number]["key"];

const SETTING_PREFIX = "emoji:";
const ids = new Map<string, string>();

export async function loadEmoji(): Promise<void> {
  try {
    const rows = await prisma.botSetting.findMany({
      where: { key: { startsWith: SETTING_PREFIX } },
    });
    ids.clear();
    for (const row of rows) ids.set(row.key.slice(SETTING_PREFIX.length), row.value);
  } catch (error) {
    // Jadval hali yaratilmagan bo'lishi mumkin (Vercel build'dagi db push kutilmoqda): oddiy emoji bilan davom etamiz.
    console.error("premium emoji sozlamalarini o'qib bo'lmadi:", error);
  }
}

export function hasEmoji(slot: string): boolean {
  return ids.has(slot);
}

export async function setEmoji(slot: EmojiSlot, customEmojiId: string | null): Promise<void> {
  const key = SETTING_PREFIX + slot;
  if (customEmojiId) {
    await prisma.botSetting.upsert({
      where: { key },
      create: { key, value: customEmojiId },
      update: { value: customEmojiId },
    });
    ids.set(slot, customEmojiId);
  } else {
    await prisma.botSetting.deleteMany({ where: { key } });
    ids.delete(slot);
  }
}

/** HTML ichiga qo'yiladigan emoji: premium tanlangan bo'lsa <tg-emoji>, aks holda oddiy emoji. */
export function em(slot: EmojiSlot): string {
  const fallback = EMOJI_SLOTS.find((s) => s.key === slot)?.fallback ?? "";
  const id = ids.get(slot);
  return id ? `<tg-emoji emoji-id="${id}">${fallback}</tg-emoji>` : fallback;
}
