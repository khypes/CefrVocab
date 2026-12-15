import { Bot } from "grammy";
import cron from "node-cron";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { registerHandlers } from "./handlers.js";
import { sendDueReminders } from "./reminders.js";

const bot = new Bot(config.botToken);
registerHandlers(bot);

bot.use(async (ctx, next) => {
  console.log(
    `update ${ctx.update.update_id} from ${ctx.from?.id ?? "?"}: ${(ctx.message?.text ?? ctx.callbackQuery?.data ?? ctx.update.message) ? "message" : "other"}`,
  );
  await next();
});

bot.catch(async (err) => {
  console.error("bot error:", err.error);
  try {
    await err.ctx.reply("⚠️ Xatolik yuz berdi. Birozdan keyin qayta urinib ko'ring.");
  } catch {
    // ignore
  }
});

async function main() {
  const me = await bot.api.getMe();
  console.log(`Logged in as @${me.username}`);
  await prisma.$queryRaw`SELECT 1`;
  console.log("Database connection OK");
  await bot.api.setChatMenuButton({ menu_button: { type: "commands" } });
  await bot.api.setMyCommands([
    { command: "quiz", description: "Quizni boshlash" },
    { command: "start", description: "Menyu" },
  ]);

  // Har soat boshida (UTC): foydalanuvchilar eslatma soatini UTC da saqlaydi.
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

  console.log("Quiz bot started (long polling).");
  await bot.start({ drop_pending_updates: true });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
