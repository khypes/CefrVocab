import { Bot, InlineKeyboard } from "grammy";
import cron from "node-cron";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { messages } from "./messages.js";
import { sendDueReminders } from "./reminders.js";

const bot = new Bot(config.botToken);
const webAppUrl = `${config.appUrl}/app`;

bot.command("start", async (ctx) => {
  const keyboard = new InlineKeyboard().webApp(messages.openButton, webAppUrl);
  await ctx.reply(messages.welcome(ctx.from?.first_name ?? "do'st"), { reply_markup: keyboard });
});

bot.command("help", (ctx) => ctx.reply(messages.help));

async function setReminders(telegramId: number | undefined, enabled: boolean): Promise<boolean> {
  if (!telegramId) return false;
  const result = await prisma.user.updateMany({
    where: { telegramId: BigInt(telegramId) },
    data: { remindersEnabled: enabled },
  });
  return result.count > 0;
}

bot.command("eslatma_on", async (ctx) => {
  const ok = await setReminders(ctx.from?.id, true);
  await ctx.reply(ok ? messages.remindersOn : messages.needStart);
});

bot.command("eslatma_off", async (ctx) => {
  const ok = await setReminders(ctx.from?.id, false);
  await ctx.reply(ok ? messages.remindersOff : messages.needStart);
});

bot.catch((err) => {
  console.error("bot error:", err.error);
});

async function main() {
  await bot.api.setChatMenuButton({
    menu_button: { type: "web_app", text: messages.openButton, web_app: { url: webAppUrl } },
  });
  await bot.api.setMyCommands([
    { command: "start", description: "Ilovani ochish" },
    { command: "eslatma_on", description: "Kunlik eslatmani yoqish" },
    { command: "eslatma_off", description: "Kunlik eslatmani o'chirish" },
    { command: "help", description: "Yordam" },
  ]);

  // Every hour at minute 0 (UTC): users choose their reminder hour in UTC.
  cron.schedule(
    "0 * * * *",
    () => {
      sendDueReminders(bot)
        .then((r) => console.log(`reminders: sent=${r.sent} failed=${r.failed}`))
        .catch((e) => console.error("reminder run failed:", e));
    },
    { timezone: "UTC" },
  );

  const shutdown = async () => {
    await bot.stop();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  console.log("Bot started (long polling).");
  await bot.start({ drop_pending_updates: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
