import { Bot } from "grammy";
import cron from "node-cron";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { registerHandlers } from "./handlers.js";
import { sendDueReminders } from "./reminders.js";

const bot = new Bot(config.botToken);
registerHandlers(bot);

bot.catch((err) => {
  console.error("bot error:", err.error);
});

async function main() {
  await bot.api.setChatMenuButton({ menu_button: { type: "commands" } });
  await bot.api.setMyCommands([
    { command: "quiz", description: "Kunlik quiz" },
    { command: "test", description: "Darajani aniqlash (A1–B2)" },
    { command: "stats", description: "Statistika va streak" },
    { command: "settings", description: "Kunlik maqsad va eslatma" },
    { command: "help", description: "Yordam" },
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
