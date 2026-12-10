import { beforeEach, describe, expect, it, vi } from "vitest";
import { Role, User } from "@prisma/client";
import { AppError } from "@/shared/lib/errors";

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockAuditCreate = vi.fn();

vi.mock("@/shared/db/prisma", () => ({
  prisma: {
    $transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        user: {
          findUnique: mockFindUnique,
          update: mockUpdate,
        },
        auditLog: {
          create: mockAuditCreate,
        },
      }),
    ),
  },
}));

import { updateUserRoleByTelegramId } from "@/features/admin-users/role-service";

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user_1",
    telegramId: BigInt(100000001),
    username: "super",
    firstName: "Super",
    lastName: null,
    photoUrl: null,
    role: Role.SUPER_ADMIN,
    isBlocked: false,
    theme: "AUTO",
    locale: "uz",
    dailyGoalNew: 10,
    placementLevel: null,
    placementScore: null,
    streakCurrent: 0,
    streakLongest: 0,
    streakFreezes: 1,
    lastStudyDate: null,
    remindersEnabled: true,
    reminderHourUtc: 4,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("updateUserRoleByTelegramId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents super admin from changing their own role", async () => {
    const actor = makeUser({ telegramId: BigInt(100000001) });
    await expect(
      updateUserRoleByTelegramId({
        actor,
        input: { telegramId: "100000001", role: Role.STUDENT },
      }),
    ).rejects.toThrowError(AppError);
  });

  it("prevents modifying another SUPER_ADMIN account", async () => {
    const actor = makeUser({ telegramId: BigInt(100000001) });
    mockFindUnique.mockResolvedValueOnce(
      makeUser({ id: "user_2", telegramId: BigInt(999), role: Role.SUPER_ADMIN }),
    );

    await expect(
      updateUserRoleByTelegramId({
        actor,
        input: { telegramId: "999", role: Role.ADMIN },
      }),
    ).rejects.toThrowError(AppError);
  });

  it("promotes a STUDENT to ADMIN and writes an AuditLog entry", async () => {
    const actor = makeUser({ id: "super_1", telegramId: BigInt(100000001) });
    const target = makeUser({ id: "student_1", telegramId: BigInt(100000003), role: Role.STUDENT });
    const promoted = { ...target, role: Role.ADMIN };

    mockFindUnique.mockResolvedValueOnce(target);
    mockUpdate.mockResolvedValueOnce(promoted);
    mockAuditCreate.mockResolvedValueOnce({});

    const result = await updateUserRoleByTelegramId({
      actor,
      input: { telegramId: "100000003", role: Role.ADMIN },
      ipAddress: "127.0.0.1",
    });

    expect(result.role).toBe(Role.ADMIN);
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "ROLE_CHANGE",
          targetId: "student_1",
        }),
      }),
    );
  });
});
