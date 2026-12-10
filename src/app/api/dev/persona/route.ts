import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isDevAuthBypassEnabled } from "@/shared/lib/env";

const personaSchema = z.object({
  persona: z.enum(["student", "admin", "super_admin"]),
});

/**
 * POST /api/dev/persona - Local development-only persona switcher. Disabled in production.
 */
export async function POST(req: NextRequest) {
  if (!isDevAuthBypassEnabled()) {
    return NextResponse.json({ ok: false, error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = personaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", message: "Noto'g'ri persona" } },
      { status: 400 },
    );
  }

  const res = NextResponse.json({ ok: true, data: { persona: parsed.data.persona } });
  res.cookies.set("b2_dev_persona", parsed.data.persona, {
    path: "/",
    sameSite: "lax",
    httpOnly: false,
  });
  return res;
}
