import type { Bot } from "grammy";
import { InlineKeyboard } from "grammy";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { messages } from "./messages.js";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

async function countDue(userId: string, now: Date): Promise<number> {
  return prisma.userWord.count({
    where: { userId, nextReviewAt: { lte: now } },
  });
}

/**
 * Sends the daily reminder to every user whose reminder hour (UTC) is the current hour
 * and who has not studied yet today. The cron in index.ts fires once per hour, so each
 * user is reminded at most once a day.
 */
export async function sendDueReminders(
  bot: Bot,
  now = new Date(),
): Promise<{ sent: number; failed: number }> {
  const hour = now.getUTCHours();
  const todayStart = startOfUtcDay(now);

  const users = await prisma.user.findMany({
    where: {
      remindersEnabled: true,
      isBlocked: false,
      reminderHourUtc: hour,
      OR: [{ lastStudyDate: null }, { lastStudyDate: { lt: todayStart } }],
    },
    select: { id: true, telegramId: true, firstName: true, streakCurrent: true },
  });

  let sent = 0;
  let failed = 0;

  for (const user of users) {
    try {
      const due = await countDue(user.id, now);
      const keyboard = new InlineKeyboard().webApp(messages.reminderButton, `${config.appUrl}/app`);
      await bot.api.sendMessage(
        Number(user.telegramId),
        messages.reminder(user.firstName, user.streakCurrent, due),
        { reply_markup: keyboard },
      );
      sent += 1;
    } catch (error) {
      failed += 1;
      const code = (error as { error_code?: number }).error_code;
      if (code === 403) {
        // User blocked the bot: stop messaging them.
        await prisma.user.update({ where: { id: user.id }, data: { isBlocked: true } });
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
