import { PrismaClient } from "@prisma/client";

/**
 * DATABASE_URL ko'pincha noto'g'ri joylashtiriladi: bo'shliq, qo'shtirnoq yoki
 * "DATABASE_URL=" matni bilan birga. Bularni tozalab, aniq xato xabarini beramiz.
 */
function cleanDatabaseUrl(raw: string | undefined): string {
  let value = (raw ?? "").trim();
  value = value.replace(/^DATABASE_URL\s*=\s*/i, "").trim();
  value = value.replace(/^["']+|["']+$/g, "").trim();

  if (!value) throw new Error("DATABASE_URL is not set");
  if (value.startsWith("prisma+postgres://")) {
    throw new Error(
      "DATABASE_URL prisma+postgres:// bilan boshlanyapti. Botga oddiy postgres://... havola kerak (Vercel'dagi DIRECT_URL).",
    );
  }
  if (!/^postgres(ql)?:\/\//.test(value)) {
    throw new Error("DATABASE_URL postgres:// yoki postgresql:// bilan boshlanishi kerak.");
  }
  return value;
}

export const prisma = new PrismaClient({
  datasources: { db: { url: cleanDatabaseUrl(process.env.DATABASE_URL) } },
});
