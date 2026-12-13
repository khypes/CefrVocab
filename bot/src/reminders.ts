import type { Bot } from "grammy";
import { InlineKeyboard } from "grammy";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { esc } from "./format.js";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function reminderText(firstName: string, streak: number, due: number): string {
  const lines = [`<b>${esc(firstName)}</b>, bugungi quiz vaqti! 📚`];
  if (due > 0) lines.push(`Takrorlash kutayotgan so'zlar: <b>${due}</b> ta.`);
  lines.push(
    streak > 0 ? `🔥 ${streak} kunlik streakni saqlab qoling.` : "Bugun yangi streak boshlang.",
  );
  return lines.join("\n");
}

/**
 * Soat boshida: eslatma soati (UTC) hozirgi soatga to'g'ri kelgan va bugun hali
 * mashq qilmagan foydalanuvchilarga quiz tugmali eslatma yuboradi.
 * Cron soatiga bir marta ishlagani uchun har kim kuniga bir marta eslatma oladi.
 */
export async function sendDueReminders(
  bot: Bot,
  now = new Date(),
): Promise<{ sent: number; failed: number }> {
  const todayStart = startOfUtcDay(now);

  const users = await prisma.user.findMany({
    where: {
      remindersEnabled: true,
      isBlocked: false,
      reminderHourUtc: now.getUTCHours(),
      OR: [{ lastStudyDate: null }, { lastStudyDate: { lt: todayStart } }],
    },
    select: { id: true, telegramId: true, firstName: true, streakCurrent: true },
  });

  let sent = 0;
  let failed = 0;
  const keyboard = new InlineKeyboard().text("▶️ Quizni boshlash", "qn");

  for (const user of users) {
    try {
      const due = await prisma.userWord.count({
        where: { userId: user.id, nextReviewAt: { lte: now } },
      });
      await bot.api.sendMessage(
        Number(user.telegramId),
        reminderText(user.firstName, user.streakCurrent, due),
        { parse_mode: "HTML", reply_markup: keyboard },
      );
      sent += 1;
    } catch (error) {
      failed += 1;
      const code = (error as { error_code?: number }).error_code;
      if (code === 403) {
        // Foydalanuvchi botni to'xtatgan: eslatmalarni o'chiramiz (admin bloklashi bilan aralashtirmaymiz).
        await prisma.user.update({ where: { id: user.id }, data: { remindersEnabled: false } });
      } else if (code === 429) {
        const retryAfter =
          (error as { parameters?: { retry_after?: number } }).parameters?.retry_after ?? 5;
        await sleep(retryAfter * 1000);
      } else {
        console.error(`reminder failed for user ${user.id}:`, error);
      }
    }
    await sleep(config.sendDelayMs);
  }

  return { sent, failed };
}
