import { z } from "zod";

/** Mijoz UTC dan necha daqiqa oldinda (Toshkent = 300). */
const utcOffsetSchema = z.coerce.number().int().min(-840).max(840);

export const decksQuerySchema = z.object({
  utcOffsetMin: utcOffsetSchema.default(0),
});

export const sessionQuerySchema = z.object({
  deckId: z.string().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  utcOffsetMin: utcOffsetSchema.default(0),
});

export const reviewBodySchema = z.object({
  wordId: z.string().min(1).max(64),
  grade: z.enum(["AGAIN", "HARD", "GOOD"]),
  clientEventId: z
    .string()
    .min(8)
    .max(64)
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "clientEventId faqat harf, raqam, '-' va '_' dan iborat bo'lishi kerak",
    ),
  responseTimeMs: z.number().int().min(0).max(600_000).optional(),
  utcOffsetMin: utcOffsetSchema.default(0),
});

export type ReviewBody = z.infer<typeof reviewBodySchema>;
