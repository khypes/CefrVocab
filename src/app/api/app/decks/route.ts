import { NextRequest } from "next/server";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { decksQuerySchema } from "@/features/study/schemas";
import { listDecks } from "@/features/study/study-service";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

/**
 * GET /api/app/decks?utcOffsetMin=300 - Nashr etilgan deck'lar va foydalanuvchining progressi.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    const query = decksQuerySchema.parse({
      utcOffsetMin: req.nextUrl.searchParams.get("utcOffsetMin") ?? undefined,
    });
    return okResponse(await listDecks(user, query.utcOffsetMin));
  } catch (error) {
    return handleApiError(error);
  }
}
