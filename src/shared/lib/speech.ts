import { getSdkInitData } from "@/shared/lib/telegram-bridge";

/**
 * Inglizcha talaffuz. Asosiy yo'l: serverdagi ElevenLabs audiosi (bir marta yaratilib bazada
 * saqlanadi). Server audio bera olmasa, brauzerning bepul Web Speech API'siga o'tiladi.
 */

export type AudioKind = "word" | "example";

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function speakEnglish(text: string): void {
  if (!isSpeechSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GB";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ba'zi WebView'larda ovoz bloklangan bo'lishi mumkin: mashqqa xalaqit bermaymiz.
  }
}

const blobUrls = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();
let serverAudioUnavailable = false;
let current: HTMLAudioElement | null = null;

function cacheKey(wordId: string, kind: AudioKind): string {
  return `${wordId}:${kind}`;
}

async function fetchAudioUrl(wordId: string, kind: AudioKind): Promise<string | null> {
  const key = cacheKey(wordId, kind);
  const cached = blobUrls.get(key);
  if (cached) return cached;
  if (serverAudioUnavailable) return null;

  const pending = inflight.get(key);
  if (pending) return pending;

  const request = (async () => {
    try {
      const headers = new Headers();
      const initData = getSdkInitData();
      if (initData) headers.set("x-telegram-init-data", initData);

      const response = await fetch(
        `/api/app/tts?wordId=${encodeURIComponent(wordId)}&kind=${kind}`,
        { headers, credentials: "same-origin" },
      );
      if (response.status === 503) {
        // ElevenLabs sozlanmagan yoki vaqtincha ishlamayapti: sessiya davomida qayta urinmaymiz.
        serverAudioUnavailable = true;
        return null;
      }
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.startsWith("audio/")) return null;

      const url = URL.createObjectURL(await response.blob());
      blobUrls.set(key, url);
      return url;
    } catch {
      return null;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, request);
  return request;
}

/** Karta ko'rsatilganda audioni oldindan yuklaydi, bosilganda esa ovoz darhol chiqadi. */
export function prefetchWordAudio(wordId: string, kind: AudioKind = "word"): void {
  void fetchAudioUrl(wordId, kind);
}

function playUrl(url: string): Promise<void> {
  current?.pause();
  const audio = new Audio(url);
  current = audio;
  return audio.play();
}

/**
 * So'z yoki misol gapni ovozlashtiradi. Audio oldindan yuklangan bo'lsa, foydalanuvchi
 * bosishi bilan sinxron ijro etiladi (iOS WebView avtoplay cheklovi uchun muhim).
 */
export function playWordAudio(wordId: string, kind: AudioKind, fallbackText: string): void {
  const cached = blobUrls.get(cacheKey(wordId, kind));
  if (cached) {
    playUrl(cached).catch(() => speakEnglish(fallbackText));
    return;
  }

  void fetchAudioUrl(wordId, kind).then((url) => {
    if (!url) {
      speakEnglish(fallbackText);
      return;
    }
    playUrl(url).catch(() => speakEnglish(fallbackText));
  });
}
