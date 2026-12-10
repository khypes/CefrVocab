import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export type ErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "USER_BLOCKED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "BAD_REQUEST"
  | "INTERNAL_ERROR";

/**
 * Domain-level error carrying HTTP status and a safe user-facing Uzbek message.
 */
export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly userMessage: string;
  public readonly details?: unknown;

  constructor(params: {
    code: ErrorCode;
    statusCode: number;
    userMessage: string;
    message?: string;
    details?: unknown;
  }) {
    super(params.message ?? params.userMessage);
    this.name = "AppError";
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.userMessage = params.userMessage;
    this.details = params.details;
  }
}

export function unauthorizedError(userMessage = "Telegram orqali autentifikatsiya talab qilinadi"): AppError {
  return new AppError({
    code: "UNAUTHORIZED",
    statusCode: 401,
    userMessage,
  });
}

export function forbiddenError(userMessage = "Bu amalni bajarish uchun ruxsatingiz yo'q"): AppError {
  return new AppError({
    code: "FORBIDDEN",
    statusCode: 403,
    userMessage,
  });
}

export function notFoundError(userMessage = "Ma'lumot topilmadi"): AppError {
  return new AppError({
    code: "NOT_FOUND",
    statusCode: 404,
    userMessage,
  });
}

/**
 * Central API error mapper. Never exposes stack traces or internal SQL details to clients.
 */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.userMessage,
          ...(error.details ? { details: error.details } : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR" satisfies ErrorCode,
          message: "Yuborilgan ma'lumotlar formati noto'g'ri",
          details: error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "CONFLICT" satisfies ErrorCode,
            message: "Bu yozuv allaqachon mavjud",
          },
        },
        { status: 409 },
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND" satisfies ErrorCode,
            message: "Qidirilgan ma'lumot topilmadi",
          },
        },
        { status: 404 },
      );
    }
  }

  console.error("[API_ERROR]", error);
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_ERROR" satisfies ErrorCode,
        message: "Serverda kutilmagan xatolik yuz berdi. Birozdan so'ng qayta urinib ko'ring.",
      },
    },
    { status: 500 },
  );
}
