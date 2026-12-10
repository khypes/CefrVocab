import { connection, NextResponse } from "next/server";
import { prisma } from "@/shared/db/prisma";

/**
 * Health check endpoint verifying application and PostgreSQL database connectivity.
 */
export async function GET(): Promise<NextResponse> {
  await connection();
  const timestamp = new Date().toISOString();

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        ok: false,
        data: {
          status: "degraded",
          database: "not_configured",
          timestamp,
        },
      },
      { status: 503 },
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      data: {
        status: "healthy",
        database: "connected",
        timestamp,
      },
    });
  } catch (error) {
    console.error("[HEALTH_CHECK_DB_ERROR]", error);
    return NextResponse.json(
      {
        ok: false,
        data: {
          status: "unhealthy",
          database: "disconnected",
          timestamp,
        },
      },
      { status: 503 },
    );
  }
}
