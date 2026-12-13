import { NextRequest } from "next/server";
import { z } from "zod";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { buildPlacementTest, submitPlacement } from "@/features/placement/placement-service";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

const submitSchema = z.object({
  answers: z
    .array(
      z.object({
        wordId: z.string().min(1).max(64),
        choiceId: z.string().min(1).max(64).nullable(),
      }),
    )
    .min(1)
    .max(40),
});

/** GET /api/app/placement - Daraja aniqlash testi savollari. */
export async function GET(req: NextRequest) {
  try {
    await requireStudentOrAbove(req);
    return okResponse({ questions: await buildPlacementTest() });
  } catch (error) {
    return handleApiError(error);
  }
}

/** POST /api/app/placement - Javoblarni tekshirib, foydalanuvchi darajasini saqlaydi. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    const input = submitSchema.parse(await req.json());
    return okResponse(await submitPlacement(user, input.answers));
  } catch (error) {
    return handleApiError(error);
  }
}
