import { Prisma } from "@prisma/client";
import { prisma } from "@/shared/db/prisma";

export interface RecordAuditParams {
  actorId: string | null;
  actorTelegramId: bigint;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

/**
 * Persists an immutable audit trail entry for admin and sensitive security operations.
 */
export async function recordAuditLog(
  params: RecordAuditParams,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const db = tx ?? prisma;
  await db.auditLog.create({
    data: {
      actorId: params.actorId,
      actorTelegramId: params.actorTelegramId,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      metadata: params.metadata,
      ipAddress: params.ipAddress ?? null,
    },
  });
}
