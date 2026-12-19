import { Bot, InlineKeyboard, type Context } from "grammy";
import { Role, type CefrLevel, type User } from "@prisma/client";
import { prisma } from "./db.js";
import { EMOJI_SLOTS, em, hasEmoji, setEmoji, type EmojiSlot } from "./emoji.js";
import { HTML, ack, show } from "./handlers.js";
import { esc } from "./format.js";
import { ensureUser } from "./user.js";
import { clearPoolCache } from "./words.js";

type AdminState =
  | { kind: "emoji"; slot: EmojiSlot }
  | { kind: "word"; level: CefrLevel }
  | { kind: "admin" };

const states = new Map<number, AdminState>();
const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2"];
const DECK_LIMIT = 60;

const isAdmin = (user: User) => user.role === Role.ADMIN || user.role === Role.SUPER_ADMIN;

const BACK = new InlineKeyboard().text("⬅️ Admin panel", "ad");

function panelKeyboard(user: User): InlineKeyboard {
  const kb = new InlineKeyboard()
    .text("🎨 Premium emoji", "ad:emoji")
    .row()
    .text("➕ Yangi so'zlar", "ad:word");
  if (user.role === Role.SUPER_ADMIN) kb.row().text("👤 Admin qo'shish", "ad:admin");
  return kb.row().text("🏠 Menyu", "menu");
}

type AdminHandler = (ctx: Context, user: User) => Promise<void>;

function adminOnly(handler: AdminHandler) {
  return async (ctx: Context) => {
    const user = await ensureUser(ctx);
    if (!user || user.isBlocked || !isAdmin(user)) {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => undefined);
      else await ctx.reply("Bu bo'lim faqat adminlar uchun.");
      return;
    }
    await handler(ctx, user);
  };
}

const showPanel: AdminHandler = async (ctx, user) => {
  await ack(ctx);
  states.delete(user.telegramId ? Number(user.telegramId) : 0);
  const [users, words] = await Promise.all([prisma.user.count(), prisma.word.count()]);
  await show(
    ctx,
    `🛠 <b>Admin panel</b>\n\nFoydalanuvchilar: <b>${users}</b>\nLug'atdagi so'zlar: <b>${words}</b>`,
    panelKeyboard(user),
  );
};

// ---- Premium emoji ------------------------------------------------------------------------

const showEmojiList: AdminHandler = async (ctx, user) => {
  await ack(ctx);
  states.delete(Number(user.telegramId));
  const kb = new InlineKeyboard();
  EMOJI_SLOTS.forEach((slot, i) => {
    kb.text(`${hasEmoji(slot.key) ? "✨" : "▫️"} ${slot.fallback} ${slot.label}`, `ae:${slot.key}`);
    if (i % 2 === 1) kb.row();
  });
  kb.row().text("⬅️ Admin panel", "ad");
  await show(
    ctx,
    `🎨 <b>Premium emoji</b>\n\nO'rinni tanlang, keyin shu o'rin uchun premium emojini xabar qilib yuboring. ✨ belgisi o'rnatilganini bildiradi.\n\n<i>Eslatma: premium emoji faqat Telegram ruxsat bergan botlarda boshqalarga ham ko'rinadi, aks holda oddiy emoji chiqadi.</i>`,
    kb,
  );
};

const pickEmojiSlot: AdminHandler = async (ctx, user) => {
  const key = (ctx.match as RegExpMatchArray)?.[1] as EmojiSlot;
  const slot = EMOJI_SLOTS.find((s) => s.key === key);
  if (!slot) return ack(ctx);
  await ack(ctx);
  states.set(Number(user.telegramId), { kind: "emoji", slot: slot.key });
  const kb = new InlineKeyboard();
  if (hasEmoji(slot.key)) kb.text("🗑 Oddiy emojiga qaytarish", `ax:${slot.key}`).row();
  kb.text("⬅️ Orqaga", "ad:emoji");
  await show(
    ctx,
    `<b>${esc(slot.label)}</b> (hozir: ${em(slot.key)})\n\nEndi premium emojini bitta xabar qilib yuboring.`,
    kb,
  );
};

const clearEmojiSlot: AdminHandler = async (ctx) => {
  const key = (ctx.match as RegExpMatchArray)?.[1] as EmojiSlot;
  if (!EMOJI_SLOTS.some((s) => s.key === key)) return ack(ctx);
  await setEmoji(key, null);
  await ack(ctx, "Qaytarildi");
  await showEmojiList(ctx, (await ensureUser(ctx))!);
};

async function handleEmojiMessage(ctx: Context, state: Extract<AdminState, { kind: "emoji" }>) {
  const entity = ctx.message?.entities?.find((e) => e.type === "custom_emoji");
  if (!entity || entity.type !== "custom_emoji") {
    await ctx.reply("Bu premium emoji emas. Premium emojini yuboring.", { reply_markup: BACK });
    return;
  }
  await setEmoji(state.slot, entity.custom_emoji_id);
  const slot = EMOJI_SLOTS.find((s) => s.key === state.slot)!;
  await ctx.reply(`Saqlandi: <b>${esc(slot.label)}</b> ${em(slot.key)}`, {
    ...HTML,
    reply_markup: new InlineKeyboard().text("🎨 Boshqa emoji", "ad:emoji").text("⬅️ Panel", "ad"),
  });
}

// ---- Yangi so'zlar --------------------------------------------------------------------------

const chooseWordLevel: AdminHandler = async (ctx) => {
  await ack(ctx);
  const kb = new InlineKeyboard();
  LEVELS.forEach((level) => kb.text(level, `aw:${level}`));
  kb.row().text("⬅️ Admin panel", "ad");
  await show(ctx, "➕ <b>Yangi so'zlar</b>\n\nQaysi daraja uchun qo'shamiz?", kb);
};

const startWordInput: AdminHandler = async (ctx, user) => {
  const level = (ctx.match as RegExpMatchArray)?.[1] as CefrLevel;
  if (!LEVELS.includes(level)) return ack(ctx);
  await ack(ctx);
  states.set(Number(user.telegramId), { kind: "word", level });
  await show(
    ctx,
    `➕ <b>${level}</b> darajaga so'z qo'shish\n\n` +
      `Har bir so'z alohida qatorda, bo'laklar <code>|</code> bilan ajratiladi:\n\n` +
      `<code>so'z | tarjima | inglizcha ta'rif | misol gap | misol tarjimasi | transkripsiya | turi</code>\n\n` +
      `Oxirgi ikkitasi (transkripsiya, turi) ixtiyoriy. Misol:\n` +
      `<code>reliable | ishonchli | able to be trusted | He is a reliable friend. | U ishonchli do'st. | /rɪˈlaɪəbl/ | adjective</code>\n\n` +
      `Bir xabarda bir nechta qator yuborish mumkin.`,
    new InlineKeyboard().text("✅ Tugatish", "ad"),
  );
};

async function getTargetDeck(level: CefrLevel) {
  const decks = await prisma.deck.findMany({
    where: { slug: { startsWith: `bot-${level.toLowerCase()}-` } },
    orderBy: { sortOrder: "desc" },
    take: 1,
  });
  const last = decks[0];
  if (last && last.wordCount < DECK_LIMIT) return last;

  const n = last ? last.sortOrder - 900 + 1 : 1;
  return prisma.deck.create({
    data: {
      slug: `bot-${level.toLowerCase()}-${n}`,
      title: `${level} qo'shimcha so'zlar ${n}`,
      topic: "custom",
      level,
      isPublished: true,
      sortOrder: 900 + n,
    },
  });
}

async function handleWordMessage(ctx: Context, state: Extract<AdminState, { kind: "word" }>) {
  const lines = (ctx.message?.text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  let added = 0;
  const problems: string[] = [];

  for (const line of lines) {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < 5 || parts.slice(0, 5).some((p) => !p)) {
      problems.push(`Format xato: ${line.slice(0, 40)}`);
      continue;
    }
    const [word, translationUz, definitionEn, exampleSentence, exampleTranslationUz] = parts;
    const normalizedWord = word!.toLowerCase();

    const duplicate = await prisma.word.findFirst({
      where: { normalizedWord, deck: { level: state.level } },
      select: { id: true },
    });
    if (duplicate) {
      problems.push(`Allaqachon bor: ${word}`);
      continue;
    }

    const deck = await getTargetDeck(state.level);
    await prisma.$transaction([
      prisma.word.create({
        data: {
          deckId: deck.id,
          word: word!,
          normalizedWord,
          transcription: parts[5] || null,
          partOfSpeech: parts[6] || "noun",
          definitionEn: definitionEn!,
          translationUz: translationUz!,
          exampleSentence: exampleSentence!,
          exampleTranslationUz: exampleTranslationUz!,
        },
      }),
      prisma.deck.update({ where: { id: deck.id }, data: { wordCount: { increment: 1 } } }),
    ]);
    added += 1;
  }

  if (added > 0) clearPoolCache();
  const report =
    `Qo'shildi: <b>${added}</b> ta` +
    (problems.length
      ? `\n\nO'tkazib yuborildi:\n${problems.map((p) => `• ${esc(p)}`).join("\n")}`
      : "");
  await ctx.reply(`${report}\n\nYana yuborishingiz mumkin.`, {
    ...HTML,
    reply_markup: new InlineKeyboard().text("✅ Tugatish", "ad"),
  });
}

// ---- Admin qo'shish -----------------------------------------------------------------------

const startAdminInput: AdminHandler = async (ctx, user) => {
  if (user.role !== Role.SUPER_ADMIN) return ack(ctx, "Faqat super admin");
  await ack(ctx);
  states.set(Number(user.telegramId), { kind: "admin" });
  const admins = await prisma.user.findMany({
    where: { role: { in: [Role.ADMIN, Role.SUPER_ADMIN] } },
    select: { telegramId: true, firstName: true, role: true },
  });
  const list = admins
    .map(
      (a) =>
        `• ${esc(a.firstName)} (<code>${a.telegramId}</code>)${a.role === Role.SUPER_ADMIN ? " ⭐" : ""}`,
    )
    .join("\n");
  await show(
    ctx,
    `👤 <b>Admin qo'shish</b>\n\nYangi adminning Telegram ID raqamini yuboring (yoki uning xabarini forward qiling).\n\nHozirgi adminlar:\n${list}`,
    BACK,
  );
};

async function handleAdminMessage(ctx: Context, actor: User) {
  if (actor.role !== Role.SUPER_ADMIN) return;
  const message = ctx.message;
  let telegramId: bigint | null = null;
  let firstName = "Admin";
  let username: string | null = null;

  if (message?.forward_origin?.type === "user") {
    const sender = message.forward_origin.sender_user;
    telegramId = BigInt(sender.id);
    firstName = sender.first_name;
    username = sender.username ?? null;
  } else if (message?.text && /^\d{5,15}$/.test(message.text.trim())) {
    telegramId = BigInt(message.text.trim());
  }

  if (telegramId === null) {
    await ctx.reply(
      "ID raqam (faqat raqamlar) yuboring yoki foydalanuvchi xabarini forward qiling.",
      {
        reply_markup: BACK,
      },
    );
    return;
  }

  await prisma.user.upsert({
    where: { telegramId },
    create: { telegramId, firstName, username, role: Role.ADMIN },
    update: { role: Role.ADMIN },
  });
  states.delete(Number(actor.telegramId));
  await ctx.reply(`Admin qo'shildi: <code>${telegramId}</code>`, { ...HTML, reply_markup: BACK });
}

// ---- Ro'yxatdan o'tkazish ------------------------------------------------------------------

export function registerAdmin(bot: Bot): void {
  bot.command("admin", adminOnly(showPanel));
  bot.callbackQuery("ad", adminOnly(showPanel));
  bot.callbackQuery("ad:emoji", adminOnly(showEmojiList));
  bot.callbackQuery(/^ae:(\w+)$/, adminOnly(pickEmojiSlot));
  bot.callbackQuery(/^ax:(\w+)$/, adminOnly(clearEmojiSlot));
  bot.callbackQuery("ad:word", adminOnly(chooseWordLevel));
  bot.callbackQuery(/^aw:(A1|A2|B1|B2)$/, adminOnly(startWordInput));
  bot.callbackQuery("ad:admin", adminOnly(startAdminInput));

  // Admin holatida yuborilgan oddiy xabarlar (buyruqlar yuqorida ushlanadi).
  bot.on("message", async (ctx, next) => {
    const state = states.get(ctx.from.id);
    if (!state) return next();

    const user = await ensureUser(ctx);
    if (!user || user.isBlocked || !isAdmin(user)) {
      states.delete(ctx.from.id);
      return next();
    }

    if (state.kind === "emoji") await handleEmojiMessage(ctx, state);
    else if (state.kind === "word") await handleWordMessage(ctx, state);
    else await handleAdminMessage(ctx, user);
  });
}
