import { config } from "./config.js";
import { prisma } from "./db.js";

/**
 * So'z talaffuzi (mp3). Avval bazadagi tayyor audio (veb-ilova va bot umumiy WordAudio jadvali),
 * bo'lmasa ElevenLabs'dan olinib saqlanadi. Kalit yo'q yoki xato bo'lsa `null`.
 */
export async function getWordAudio(wordId: string, text: string): Promise<Buffer | null> {
  const cached = await prisma.wordAudio.findUnique({
    where: { wordId_kind: { wordId, kind: "word" } },
    select: { audio: true },
  });
  if (cached) return Buffer.from(cached.audio);

  if (!config.elevenLabsApiKey) return null;

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(config.elevenLabsVoiceId)}?output_format=mp3_44100_64`,
      {
        method: "POST",
        headers: {
          "xi-api-key": config.elevenLabsApiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({ text, model_id: config.elevenLabsModelId, language_code: "en" }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok) {
      console.error(`[audio] ElevenLabs responded ${response.status}`);
      return null;
    }
    const audio = Buffer.from(await response.arrayBuffer());
    await prisma.wordAudio
      .create({
        data: { wordId, kind: "word", mimeType: "audio/mpeg", audio: new Uint8Array(audio) },
      })
      .catch(() => undefined); // parallel so'rov allaqachon saqlagan bo'lishi mumkin
    return audio;
  } catch (error) {
    console.error("[audio] failed:", error);
    return null;
  }
}
