import { NextRequest } from "next/server";
import { ThemePreference } from "@prisma/client";
import { z } from "zod";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { prisma } from "@/shared/db/prisma";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

const updateProfileSchema = z.object({
  theme: z.nativeEnum(ThemePreference).optional(),
  dailyGoalNew: z.number().int().min(3).max(50).optional(),
  remindersEnabled: z.boolean().optional(),
});

function serializeUser(user: Awaited<ReturnType<typeof requireStudentOrAbove>>) {
  return {
    id: user.id,
    telegramId: user.telegramId.toString(),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    photoUrl: user.photoUrl,
    role: user.role,
    theme: user.theme,
    locale: user.locale,
    dailyGoalNew: user.dailyGoalNew,
    placementLevel: user.placementLevel,
    placementScore: user.placementScore,
    streakCurrent: user.streakCurrent,
    streakLongest: user.streakLongest,
    streakFreezes: user.streakFreezes,
    remindersEnabled: user.remindersEnabled,
  };
}

/**
 * GET /api/app/me - Returns the authenticated user's profile and DB-verified role.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    return okResponse(serializeUser(user));
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PATCH /api/app/me - Updates user learning and theme preferences.
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    const body = await req.json();
    const input = updateProfileSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: input,
    });

    return okResponse(serializeUser(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
