import { prisma } from "@/shared/db/prisma";
import { AppError, notFoundError } from "@/shared/lib/errors";

export type TtsKind = "word" | "example";

const DEFAULT_VOICE_ID = "Xb7hH8MSUJpSbSDYk0k2"; // Alice: clear British educator (premade)
const DEFAULT_MODEL_ID = "eleven_flash_v2_5";

export interface AudioPayload {
  audio: Buffer;
  mimeType: string;
}

export function isTtsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY?.trim());
}

async function synthesize(text: string): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError({
      code: "INTERNAL_ERROR",
      statusCode: 503,
      userMessage: "Ovozli talaffuz hozircha mavjud emas",
    });
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_64`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_MODEL_ID,
        language_code: "en",
      }),
      signal: AbortSignal.timeout(15_000),
    },
  );

  if (!response.ok) {
    console.error(`[TTS] ElevenLabs responded ${response.status}`);
    throw new AppError({
      code: "INTERNAL_ERROR",
      statusCode: 503,
      userMessage: "Ovozli talaffuz hozircha mavjud emas",
    });
  }
  return Buffer.from(await response.arrayBuffer());
}

/**
 * So'z yoki misol gapning talaffuzini qaytaradi. Birinchi so'rovda ElevenLabs'dan olinib
 * bazaga saqlanadi, keyingi barcha foydalanuvchilar uchun tayyor audio beriladi
 * (kreditlar faqat bir marta sarflanadi).
 */
export async function getWordAudio(wordId: string, kind: TtsKind): Promise<AudioPayload> {
  const cached = await prisma.wordAudio.findUnique({
    where: { wordId_kind: { wordId, kind } },
    select: { audio: true, mimeType: true },
  });
  if (cached) {
    return { audio: Buffer.from(cached.audio), mimeType: cached.mimeType };
  }

  const word = await prisma.word.findUnique({
    where: { id: wordId },
    select: { word: true, exampleSentence: true },
  });
  if (!word) throw notFoundError("So'z topilmadi");

  const text = (kind === "word" ? word.word : word.exampleSentence).trim();
  const audio = await synthesize(text);

  try {
    await prisma.wordAudio.create({
      data: { wordId, kind, mimeType: "audio/mpeg", audio: new Uint8Array(audio) },
    });
  } catch {
    // Parallel so'rov allaqachon saqlagan bo'lishi mumkin (unique): audio baribir yaroqli.
  }
  return { audio, mimeType: "audio/mpeg" };
}
