import { NextResponse } from "next/server";

/**
 * Standard JSON success response helper. Converts BigInt values safely to strings.
 */
export function okResponse<T>(data: T, status = 200): NextResponse {
  const serialized = JSON.parse(
    JSON.stringify(data, (_key, value) => (typeof value === "bigint" ? value.toString() : value)),
  ) as T;

  return NextResponse.json({ ok: true, data: serialized }, { status });
}
