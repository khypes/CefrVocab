import { NextRequest } from "next/server";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { recordAuditLog } from "@/features/admin-users/audit";
import { prisma } from "@/shared/db/prisma";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";
import { uz } from "@/shared/i18n/uz";

/**
 * DELETE /api/app/gdpr - Permanently deletes all personal user data (UserWords, ReviewLogs, Badges, User).
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);

    await prisma.$transaction(async (tx) => {
      await recordAuditLog(
        {
          actorId: null,
          actorTelegramId: user.telegramId,
          action: "GDPR_ACCOUNT_DELETE",
          targetType: "User",
          targetId: user.id,
          metadata: { deletedAt: new Date().toISOString() },
        },
        tx,
      );

      await tx.user.delete({
        where: { id: user.id },
      });
    });

    return okResponse({ deleted: true, message: uz.gdpr.deletedMessage });
  } catch (error) {
    return handleApiError(error);
  }
}
