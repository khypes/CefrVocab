"use client";

import { getSdkInitData } from "@/shared/lib/telegram-bridge";

export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiFailure {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

/**
 * Reads Telegram WebApp initData via @telegram-apps/sdk when running inside Telegram Mini App.
 */
export function getTelegramInitData(): string {
  return getSdkInitData();
}

/**
 * Performs a typed JSON API request attaching Telegram initData automatically when available.
 */
export async function apiFetch<T>(url: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  const initData = getTelegramInitData();
  if (initData) {
    headers.set("x-telegram-init-data", initData);
  }

  try {
    const response = await fetch(url, {
      ...init,
      headers,
      credentials: "same-origin",
    });
    const payload = (await response.json()) as ApiResponse<T>;
    return payload;
  } catch {
    return {
      ok: false,
      error: {
        code: "NETWORK_ERROR",
        message: "Internet aloqasi bilan muammo yuz berdi. Qayta urinib ko'ring.",
      },
    };
  }
}
