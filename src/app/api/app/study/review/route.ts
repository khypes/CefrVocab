import { NextRequest } from "next/server";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { reviewBodySchema } from "@/features/study/schemas";
import { recordReview } from "@/features/study/study-service";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

/**
 * POST /api/app/study/review - Bitta flashcard javobini qayd etadi (SM-2 + ReviewLog + streak).
 * `clientEventId` tufayli idempotent: tarmoq uzilib qayta yuborilsa, ikki marta hisoblanmaydi.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    const body: unknown = await req.json().catch(() => null);
    const input = reviewBodySchema.parse(body);
    return okResponse(await recordReview(user, input));
  } catch (error) {
    return handleApiError(error);
  }
}
