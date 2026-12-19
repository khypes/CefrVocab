import { Bot, InlineKeyboard, InputFile, type Context } from "grammy";
import type { User } from "@prisma/client";
import type { QuestionOption } from "../../src/features/quiz/questions.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { getWordAudio } from "./audio.js";
import {
  GOAL_OPTIONS,
  HELP_TEXT,
  HOUR_OPTIONS,
  MENU_BUTTON,
  optionsKeyboard,
  placementQuestionText,
  placementResultKeyboard,
  placementResultText,
  quizDoneKeyboard,
  quizDoneText,
  quizQuestionText,
  quizResultKeyboard,
  quizResultText,
  settingsKeyboard,
  settingsText,
  statsText,
  welcomeKeyboard,
  welcomeText,
} from "./format.js";
import { finishPlacement, placementProgress, startPlacementRun } from "./placement.js";
import { nextQuizQuestion } from "./quiz.js";
import { recordAnswer } from "./srs.js";
import { ensureUser } from "./user.js";
import { WORD_SELECT } from "./words.js";

type Handler = (ctx: Context, user: User) => Promise<void>;

export const HTML = { parse_mode: "HTML" as const };
const offsetHours = Math.round(config.utcOffsetMin / 60);

function utcHourFromLocal(localHour: number): number {
  return (((localHour - offsetHours) % 24) + 24) % 24;
}

function localHourFromUtc(utcHour: number): number {
  return (((utcHour + offsetHours) % 24) + 24) % 24;
}

/** Foydalanuvchini topadi/yaratadi va admin tomonidan bloklanganlarni o'tkazib yuboradi. */
function withUser(handler: Handler) {
  return async (ctx: Context) => {
    const user = await ensureUser(ctx);
    if (!user || user.isBlocked) {
      if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => undefined);
      return;
    }
    await handler(ctx, user);
  };
}

/** Xabarni tahrirlaydi (tugma bosilganda) yoki yangi xabar yuboradi (buyruq kelganda). */
export async function show(
  ctx: Context,
  text: string,
  reply_markup?: import("grammy").InlineKeyboard,
): Promise<void> {
  if (ctx.callbackQuery?.message) {
    try {
      await ctx.editMessageText(text, { ...HTML, reply_markup });
      return;
    } catch (error) {
      const description = String((error as { description?: string }).description ?? "");
      if (description.includes("message is not modified")) return;
      // Xabar juda eski yoki o'chirilgan: yangisini yuboramiz.
    }
  }
  await ctx.reply(text, { ...HTML, reply_markup });
}

export async function ack(ctx: Context, text?: string): Promise<void> {
  if (ctx.callbackQuery)
    await ctx.answerCallbackQuery(text ? { text } : undefined).catch(() => undefined);
}

// ---- /start, /help -----------------------------------------------------------------------

const handleStart: Handler = async (ctx, user) => {
  await ack(ctx);
  await show(
    ctx,
    welcomeText(user.firstName, user.placementLevel),
    welcomeKeyboard(user.placementLevel !== null, config.appUrl, user.role !== "STUDENT"),
  );
};

// ---- Daraja aniqlash testi ---------------------------------------------------------------

async function showPlacementStep(ctx: Context, user: User, runId: string): Promise<void> {
  const progress = await placementProgress(runId);
  if (!progress.question) {
    const result = await finishPlacement(user.id, runId);
    await show(ctx, placementResultText(result), placementResultKeyboard);
    return;
  }

  const question = progress.question;
  const options = question.options as unknown as QuestionOption[];
  const word = await prisma.word.findUnique({
    where: { id: question.wordId },
    select: { word: true, transcription: true },
  });
  if (!word) {
    await show(ctx, "Savolni yuklab bo'lmadi. /test ni qayta bosing.");
    return;
  }

  await show(
    ctx,
    placementQuestionText(word.word, word.transcription, progress.answered + 1, progress.total),
    optionsKeyboard("pa", question.id, options, true),
  );
}

const handlePlacementStart: Handler = async (ctx, user) => {
  await ack(ctx);
  const runId = await startPlacementRun(user);
  if (!runId) {
    await show(ctx, "Test uchun lug'atda yetarli so'z yo'q. Keyinroq urinib ko'ring.");
    return;
  }
  await showPlacementStep(ctx, user, runId);
};

const handlePlacementAnswer: Handler = async (ctx, user) => {
  const [, questionId, rawIndex] = (ctx.match as RegExpMatchArray) ?? [];
  const choice = Number(rawIndex);

  const question = await prisma.botQuestion.findFirst({
    where: { id: questionId, userId: user.id, mode: "placement" },
  });
  if (!question || !question.runId) {
    await ack(ctx, "Savol topilmadi. /test ni qayta bosing.");
    return;
  }

  // Bir xil tugma ikki marta bosilsa, javob faqat bir marta hisoblanadi.
  const claimed = await prisma.botQuestion.updateMany({
    where: { id: question.id, answeredAt: null },
    data: {
      chosenIndex: choice,
      isCorrect: choice === question.correctIndex,
      answeredAt: new Date(),
    },
  });
  await ack(ctx, claimed.count === 0 ? "Bu savolga allaqachon javob berilgan" : undefined);

  await showPlacementStep(ctx, user, question.runId);
};

// ---- Kunlik quiz ---------------------------------------------------------------------------

/** Daraja hali aniqlanmagan bo'lsa, savol tagida testga o'tish tugmasi ko'rsatiladi. */
function withLevelHint(kb: InlineKeyboard, noLevel: boolean): InlineKeyboard {
  return noLevel ? kb.row().text("📊 Darajani aniqlash", "pt") : kb;
}

const handleQuiz: Handler = async (ctx, user) => {
  await ack(ctx);
  const next = await nextQuizQuestion(user);

  if (next.done) {
    const fresh = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { streakCurrent: true },
    });
    await show(ctx, quizDoneText(next.reason, fresh.streakCurrent), quizDoneKeyboard);
    return;
  }

  await show(
    ctx,
    quizQuestionText(next.question.kind, next.question.stem, next.word, next.isNew),
    withLevelHint(
      optionsKeyboard("qa", next.questionId, next.question.options, false),
      user.placementLevel === null,
    ),
  );
};

const handleQuizAnswer: Handler = async (ctx, user) => {
  const [, questionId, rawIndex] = (ctx.match as RegExpMatchArray) ?? [];
  const choice = Number(rawIndex);

  const question = await prisma.botQuestion.findFirst({
    where: { id: questionId, userId: user.id, mode: "quiz" },
  });
  if (!question) {
    await ack(ctx, "Savol topilmadi. /quiz ni bosing.");
    return;
  }

  const correct = choice === question.correctIndex;
  const claimed = await prisma.botQuestion.updateMany({
    where: { id: question.id, answeredAt: null },
    data: { chosenIndex: choice, isCorrect: correct, answeredAt: new Date() },
  });
  if (claimed.count === 0) {
    await ack(ctx, "Bu savolga allaqachon javob berilgan");
    return;
  }
  await ack(ctx, correct ? "✅" : "❌");

  const word = await prisma.word.findUnique({
    where: { id: question.wordId },
    select: WORD_SELECT,
  });
  if (!word) {
    await show(
      ctx,
      "So'z topilmadi (o'chirilgan bo'lishi mumkin). Keyingisiga o'ting.",
      quizDoneKeyboard,
    );
    return;
  }

  const outcome = await recordAnswer({
    userId: user.id,
    wordId: word.id,
    correct,
    eventId: `bot-${question.id}`,
  });

  const options = question.options as unknown as QuestionOption[];
  await show(
    ctx,
    quizResultText({
      correct,
      word,
      correctText: options[question.correctIndex]?.text ?? word.translationUz,
      intervalDays: outcome?.intervalDays ?? 1,
      streak: outcome?.streakCurrent ?? user.streakCurrent,
      streakChanged: outcome?.streakChanged ?? false,
      usedFreeze: outcome?.usedFreeze ?? false,
      earnedFreeze: outcome?.earnedFreeze ?? false,
    }),
    quizResultKeyboard(word.id),
  );
};

const handleSound: Handler = async (ctx) => {
  const wordId = (ctx.match as RegExpMatchArray)?.[1];
  await ack(ctx, "🔊");
  if (!wordId) return;

  const word = await prisma.word.findUnique({ where: { id: wordId }, select: { word: true } });
  if (!word) return;

  const audio = await getWordAudio(wordId, word.word);
  if (!audio) {
    await ctx.reply("Talaffuz hozircha mavjud emas.");
    return;
  }
  await ctx.replyWithAudio(new InputFile(audio, `${word.word}.mp3`), {
    title: word.word,
    performer: "CEFR Quiz",
  });
};

// ---- Statistika va sozlamalar --------------------------------------------------------------

const handleStats: Handler = async (ctx, user) => {
  await ack(ctx);
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [fresh, started, mastered, due, total, correct] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { streakCurrent: true, streakLongest: true, placementLevel: true },
    }),
    prisma.userWord.count({ where: { userId: user.id } }),
    prisma.userWord.count({ where: { userId: user.id, intervalDays: { gte: 21 } } }),
    prisma.userWord.count({ where: { userId: user.id, nextReviewAt: { lte: now } } }),
    prisma.reviewLog.count({ where: { userId: user.id, reviewedAt: { gte: weekAgo } } }),
    prisma.reviewLog.count({
      where: { userId: user.id, reviewedAt: { gte: weekAgo }, isCorrect: true },
    }),
  ]);

  await show(
    ctx,
    statsText({
      level: fresh.placementLevel,
      streak: fresh.streakCurrent,
      longest: fresh.streakLongest,
      started,
      mastered,
      due,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : null,
    }),
    quizDoneKeyboardWithQuiz,
  );
};

const quizDoneKeyboardWithQuiz = new InlineKeyboard()
  .text("▶️ Quiz", "qn")
  .text("⚙️ Sozlamalar", "settings");

async function showSettings(
  ctx: Context,
  user: Pick<User, "dailyGoalNew" | "remindersEnabled" | "reminderHourUtc">,
) {
  const localHour = localHourFromUtc(user.reminderHourUtc);
  await show(
    ctx,
    settingsText(user.dailyGoalNew, user.remindersEnabled, localHour),
    settingsKeyboard(user.dailyGoalNew, user.remindersEnabled, localHour),
  );
}

const handleSettings: Handler = async (ctx, user) => {
  await ack(ctx);
  await showSettings(ctx, user);
};

const handleGoal: Handler = async (ctx, user) => {
  const goal = Number((ctx.match as RegExpMatchArray)?.[1]);
  if (!GOAL_OPTIONS.includes(goal)) return ack(ctx);
  await ack(ctx, "Saqlandi");
  await showSettings(
    ctx,
    await prisma.user.update({ where: { id: user.id }, data: { dailyGoalNew: goal } }),
  );
};

const handleReminderToggle: Handler = async (ctx, user) => {
  const enabled = (ctx.match as RegExpMatchArray)?.[1] === "on";
  await ack(ctx, "Saqlandi");
  await showSettings(
    ctx,
    await prisma.user.update({ where: { id: user.id }, data: { remindersEnabled: enabled } }),
  );
};

const handleHour: Handler = async (ctx, user) => {
  const hour = Number((ctx.match as RegExpMatchArray)?.[1]);
  if (!HOUR_OPTIONS.includes(hour)) return ack(ctx);
  await ack(ctx, "Saqlandi");
  await showSettings(
    ctx,
    await prisma.user.update({
      where: { id: user.id },
      data: { reminderHourUtc: utcHourFromLocal(hour), remindersEnabled: true },
    }),
  );
};

export function registerHandlers(bot: Bot): void {
  bot.command("start", withUser(handleStart));
  bot.command(
    "help",
    withUser(async (ctx) => void (await ctx.reply(HELP_TEXT, HTML))),
  );
  bot.command("test", withUser(handlePlacementStart));
  bot.command("quiz", withUser(handleQuiz));
  bot.command("stats", withUser(handleStats));
  bot.command("settings", withUser(handleSettings));

  bot.callbackQuery("menu", withUser(handleStart));
  bot.callbackQuery("pt", withUser(handlePlacementStart));
  bot.callbackQuery(/^pa:([^:]+):(-?\d+)$/, withUser(handlePlacementAnswer));
  bot.callbackQuery("qn", withUser(handleQuiz));
  bot.callbackQuery(/^qa:([^:]+):(\d+)$/, withUser(handleQuizAnswer));
  bot.callbackQuery(/^snd:(.+)$/, withUser(handleSound));
  bot.callbackQuery("stats", withUser(handleStats));
  bot.callbackQuery("settings", withUser(handleSettings));
  bot.callbackQuery(/^sg:(\d+)$/, withUser(handleGoal));
  bot.callbackQuery(/^sr:(on|off)$/, withUser(handleReminderToggle));
  bot.callbackQuery(/^sh:(\d+)$/, withUser(handleHour));
  bot.callbackQuery("noop", (ctx) => ctx.answerCallbackQuery());
}
