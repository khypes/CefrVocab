import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { requireAdmin, requireSuperAdmin } from "@/features/auth/auth-service";
import { updateRoleSchema, updateUserRoleByTelegramId } from "@/features/admin-users/role-service";
import { prisma } from "@/shared/db/prisma";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

/**
 * GET /api/admin/roles - Lists ADMIN and SUPER_ADMIN accounts from DB.
 */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin(req);
    const staff = await prisma.user.findMany({
      where: { role: { in: [Role.ADMIN, Role.SUPER_ADMIN] } },
      select: {
        id: true,
        telegramId: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
    });

    return okResponse({ staff });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/admin/roles - SUPER_ADMIN promotes or demotes a user by Telegram ID.
 */
export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireSuperAdmin(req);
    const body = await req.json();
    const input = updateRoleSchema.parse(body);

    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    const updated = await updateUserRoleByTelegramId({ actor, input, ipAddress });

    return okResponse({
      id: updated.id,
      telegramId: updated.telegramId.toString(),
      firstName: updated.firstName,
      username: updated.username,
      role: updated.role,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
