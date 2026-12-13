import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentOrAbove } from "@/features/auth/auth-service";
import { getWordAudio } from "@/features/placement/tts-service";
import { handleApiError } from "@/shared/lib/errors";

const querySchema = z.object({
  wordId: z.string().min(1).max(64),
  kind: z.enum(["word", "example"]).default("word"),
});

/**
 * GET /api/app/tts?wordId=...&kind=word|example - so'z yoki misol gapning mp3 talaffuzi.
 * Matn mijozdan emas, bazadan olinadi, shuning uchun begona matnni ovozlashtirib bo'lmaydi.
 */
export async function GET(req: NextRequest) {
  try {
    await requireStudentOrAbove(req);
    const query = querySchema.parse({
      wordId: req.nextUrl.searchParams.get("wordId") ?? undefined,
      kind: req.nextUrl.searchParams.get("kind") ?? undefined,
    });
    const { audio, mimeType } = await getWordAudio(query.wordId, query.kind);
    return new NextResponse(new Uint8Array(audio), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(audio.length),
        // Audio o'zgarmaydi: brauzer uzoq saqlasin (foydalanuvchiga xos, shuning uchun private).
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
