import type { Context } from "grammy";
import { Role, type User } from "@prisma/client";
import { config } from "./config.js";
import { prisma } from "./db.js";

/** Telegram foydalanuvchisini bazadan topadi yoki yaratadi (veb-ilova bilan bir xil User jadvali). */
export async function ensureUser(ctx: Context): Promise<User | null> {
  const from = ctx.from;
  if (!from || from.is_bot) return null;

  const telegramId = BigInt(from.id);
  const existing = await prisma.user.findUnique({ where: { telegramId } });
  if (existing) return existing;

  return prisma.user.create({
    data: {
      telegramId,
      username: from.username ?? null,
      firstName: from.first_name,
      lastName: from.last_name ?? null,
      role: String(from.id) === config.superAdminTelegramId ? Role.SUPER_ADMIN : Role.STUDENT,
    },
  });
}
