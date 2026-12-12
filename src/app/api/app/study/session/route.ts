import { NextRequest } from "next/server";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { sessionQuerySchema } from "@/features/study/schemas";
import { buildSession } from "@/features/study/study-service";
import { okResponse } from "@/shared/lib/api-response";
import { handleApiError } from "@/shared/lib/errors";

/**
 * GET /api/app/study/session?deckId=&limit=20&utcOffsetMin=300
 * Takrorlash vaqti kelgan so'zlar va kunlik maqsad doirasidagi yangi so'zlarni qaytaradi.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireStudentOrAbove(req);
    const params = req.nextUrl.searchParams;
    const query = sessionQuerySchema.parse({
      deckId: params.get("deckId") ?? undefined,
      limit: params.get("limit") ?? undefined,
      utcOffsetMin: params.get("utcOffsetMin") ?? undefined,
    });
    return okResponse(await buildSession(user, query));
  } catch (error) {
    return handleApiError(error);
  }
}
