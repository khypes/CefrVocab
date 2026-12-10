import { NextRequest } from "next/server";
import { Role, User } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";
import {
  getServerEnv,
  isDevAuthBypassEnabled,
  requireTelegramBotToken,
} from "@/shared/lib/env";
import { AppError, forbiddenError, unauthorizedError } from "@/shared/lib/errors";
import { verifyTelegramInitData } from "./telegram-init-data";

export const DEV_PERSONA_TELEGRAM_IDS = {
  student: BigInt(100000003),
  admin: BigInt(100000002),
  super_admin: BigInt(100000001),
} as const;

export type DevPersona = keyof typeof DEV_PERSONA_TELEGRAM_IDS;

/**
 * Extracts raw Telegram initData from `Authorization: tma <raw>` or `x-telegram-init-data`.
 */
export function extractInitDataFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("tma ")) {
    return authHeader.slice(4).trim();
  }
  const customHeader = req.headers.get("x-telegram-init-data");
  return customHeader ? customHeader.trim() : null;
}

/**
 * Resolves the authenticated User from PostgreSQL.
 * Always reads role and block status from DB; never trusts client-supplied role values.
 */
export async function authenticateRequest(req: NextRequest): Promise<User> {
  const rawInitData = extractInitDataFromRequest(req);

  if (!rawInitData && isDevAuthBypassEnabled()) {
    const devPersonaHeader = req.headers.get("x-dev-persona") ?? req.cookies.get("b2_dev_persona")?.value;
    const persona: DevPersona =
      devPersonaHeader === "admin" || devPersonaHeader === "super_admin"
        ? devPersonaHeader
        : "student";

    const telegramId = DEV_PERSONA_TELEGRAM_IDS[persona];
    const devUser = await prisma.user.findUnique({ where: { telegramId } });

    if (!devUser) {
      throw unauthorizedError(
        "Dev foydalanuvchi bazada topilmadi. Avval `npm run db:seed` buyrug'ini ishga tushiring.",
      );
    }

    if (devUser.isBlocked) {
      throw new AppError({
        code: "USER_BLOCKED",
        statusCode: 403,
        userMessage: "Hisobingiz administrator tomonidan bloklangan",
      });
    }

    return devUser;
  }

  if (!rawInitData) {
    throw unauthorizedError();
  }

  const env = getServerEnv();
  const botToken = requireTelegramBotToken();
  const verified = verifyTelegramInitData(rawInitData, {
    botToken,
    maxAgeSeconds: env.TELEGRAM_AUTH_MAX_AGE_SECONDS,
  });

  const tgId = BigInt(verified.user.id);
  const isConfiguredSuperAdmin =
    env.SUPER_ADMIN_TELEGRAM_ID !== undefined &&
    BigInt(env.SUPER_ADMIN_TELEGRAM_ID) === tgId;

  const user = await prisma.user.upsert({
    where: { telegramId: tgId },
    create: {
      telegramId: tgId,
      username: verified.user.username ?? null,
      firstName: verified.user.first_name,
      lastName: verified.user.last_name ?? null,
      photoUrl: verified.user.photo_url ?? null,
      role: isConfiguredSuperAdmin ? Role.SUPER_ADMIN : Role.STUDENT,
    },
    update: {
      username: verified.user.username ?? null,
      firstName: verified.user.first_name,
      lastName: verified.user.last_name ?? null,
      photoUrl: verified.user.photo_url ?? null,
      ...(isConfiguredSuperAdmin ? { role: Role.SUPER_ADMIN } : {}),
    },
  });

  if (user.isBlocked) {
    throw new AppError({
      code: "USER_BLOCKED",
      statusCode: 403,
      userMessage: "Hisobingiz administrator tomonidan bloklangan",
    });
  }

  return user;
}

/**
 * Ensures the request is authenticated and the user possesses one of the allowed DB roles.
 */
export async function requireRole(req: NextRequest, allowedRoles: readonly Role[]): Promise<User> {
  const user = await authenticateRequest(req);
  if (!allowedRoles.includes(user.role)) {
    throw forbiddenError();
  }
  return user;
}

export async function requireStudentOrAbove(req: NextRequest): Promise<User> {
  return authenticateRequest(req);
}

export async function requireAdmin(req: NextRequest): Promise<User> {
  return requireRole(req, [Role.ADMIN, Role.SUPER_ADMIN]);
}

export async function requireSuperAdmin(req: NextRequest): Promise<User> {
  return requireRole(req, [Role.SUPER_ADMIN]);
}
