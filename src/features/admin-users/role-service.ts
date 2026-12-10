import { Role, User } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/shared/db/prisma";
import { AppError, notFoundError } from "@/shared/lib/errors";
import { recordAuditLog } from "./audit";

export const updateRoleSchema = z.object({
  telegramId: z.string().regex(/^\d+$/, "Telegram ID faqat raqamlardan iborat bo'lishi kerak"),
  role: z.enum([Role.STUDENT, Role.ADMIN]),
});

export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

/**
 * Allows a SUPER_ADMIN to promote a user to ADMIN or demote an ADMIN back to STUDENT.
 * Records an audit entry atomically and prevents modifying SUPER_ADMIN accounts or self-demotion.
 */
export async function updateUserRoleByTelegramId(params: {
  actor: User;
  input: UpdateRoleInput;
  ipAddress?: string | null;
}): Promise<User> {
  const targetTelegramId = BigInt(params.input.telegramId);

  if (targetTelegramId === params.actor.telegramId) {
    throw new AppError({
      code: "BAD_REQUEST",
      statusCode: 400,
      userMessage: "O'zingizning rolingizni o'zgartira olmaysiz",
    });
  }

  return prisma.$transaction(async (tx) => {
    const targetUser = await tx.user.findUnique({
      where: { telegramId: targetTelegramId },
    });

    if (!targetUser) {
      throw notFoundError(
        "Bu Telegram ID li foydalanuvchi topilmadi. U avval ilovaga kirgan bo'lishi kerak.",
      );
    }

    if (targetUser.role === Role.SUPER_ADMIN) {
      throw new AppError({
        code: "FORBIDDEN",
        statusCode: 403,
        userMessage: "SUPER_ADMIN rolini o'zgartirish mumkin emas",
      });
    }

    const updated = await tx.user.update({
      where: { id: targetUser.id },
      data: { role: params.input.role },
    });

    await recordAuditLog(
      {
        actorId: params.actor.id,
        actorTelegramId: params.actor.telegramId,
        action: "ROLE_CHANGE",
        targetType: "User",
        targetId: targetUser.id,
        metadata: {
          previousRole: targetUser.role,
          newRole: params.input.role,
          targetTelegramId: targetTelegramId.toString(),
        },
        ipAddress: params.ipAddress,
      },
      tx,
    );

    return updated;
  });
}
