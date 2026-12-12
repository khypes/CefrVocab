/**
 * Brauzerning bepul Web Speech API (SpeechSynthesis) orqali inglizcha talaffuz.
 * Qo'llab-quvvatlanmasa jimgina hech narsa qilmaydi.
 */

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
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ba'zi WebView'larda ovoz bloklangan bo'lishi mumkin — mashqqa xalaqit bermaymiz.
  }
}
