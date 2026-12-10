import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, RATE_LIMIT_PRESETS } from "@/shared/lib/rate-limit";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), geolocation=(), payment=()");
  // Allow embedding inside Telegram WebApp iframes while blocking arbitrary origins
  res.headers.set(
    "Content-Security-Policy",
    "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org;",
  );
  return res;
}

/**
 * Global middleware applying security headers, API rate limiting, and early /api/admin credential gating.
 * Database role verification is enforced per route handler via requireAdmin/requireSuperAdmin.
 */
export function middleware(req: NextRequest): NextResponse {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const ip = getClientIp(req);
    const isAdminApi = pathname.startsWith("/api/admin/");
    const preset = isAdminApi ? RATE_LIMIT_PRESETS.adminApi : RATE_LIMIT_PRESETS.appApi;
    const rateResult = checkRateLimit(`${isAdminApi ? "admin" : "app"}:${ip}`, preset);

    if (!rateResult.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((rateResult.resetAt - Date.now()) / 1000));
      const blockedRes = NextResponse.json(
        {
          ok: false,
          error: {
            code: "RATE_LIMITED",
            message: "Juda ko'p so'rov yuborildi. Biroz kutib qayta urinib ko'ring.",
          },
        },
        { status: 429 },
      );
      blockedRes.headers.set("Retry-After", String(retryAfterSec));
      blockedRes.headers.set("X-RateLimit-Limit", String(rateResult.limit));
      blockedRes.headers.set("X-RateLimit-Remaining", "0");
      return applySecurityHeaders(blockedRes);
    }

    if (isAdminApi) {
      const hasInitData =
        Boolean(req.headers.get("x-telegram-init-data")) ||
        Boolean(req.headers.get("authorization")?.toLowerCase().startsWith("tma "));
      const hasDevBypass =
        process.env.NODE_ENV !== "production" &&
        process.env.DEV_AUTH_BYPASS === "true" &&
        (Boolean(req.headers.get("x-dev-persona")) || Boolean(req.cookies.get("b2_dev_persona")));

      if (!hasInitData && !hasDevBypass) {
        return applySecurityHeaders(
          NextResponse.json(
            {
              ok: false,
              error: {
                code: "UNAUTHORIZED",
                message: "Admin API uchun Telegram autentifikatsiyasi talab qilinadi",
              },
            },
            { status: 401 },
          ),
        );
      }
    }

    const res = NextResponse.next();
    res.headers.set("X-RateLimit-Limit", String(rateResult.limit));
    res.headers.set("X-RateLimit-Remaining", String(rateResult.remaining));
    return applySecurityHeaders(res);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
