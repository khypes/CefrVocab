/**
 * Viktorina savollarini yaratishning sof mantiqi (DB'siz, Telegram'siz, testlanadi).
 * Bot va (kerak bo'lsa) veb-ilova bir xil generatordan foydalanadi.
 */

export type QuestionKind = "en_uz" | "uz_en" | "cloze";

export interface WordLite {
  id: string;
  word: string;
  translationUz: string;
  exampleSentence: string;
}

export interface QuestionOption {
  wordId: string;
  text: string;
}

export interface BuiltQuestion {
  kind: QuestionKind;
  /** Savol matni: inglizcha so'z, o'zbekcha tarjima yoki bo'sh joyli gap. */
  stem: string;
  options: QuestionOption[];
  correctIndex: number;
}

export const OPTION_COUNT = 4;

/** Takrorlashlar soni oshgan sari savol qiyinlashadi: tanish -> eslab qolish -> kontekst. */
export function pickKind(repetitions: number, clozePossible: boolean): QuestionKind {
  if (repetitions >= 4 && clozePossible) return "cloze";
  if (repetitions >= 2) return "uz_en";
  return "en_uz";
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** So'zning gapda uchrashi mumkin bo'lgan oddiy shakllari (s, es, ed, ing, ies, ied, ...). */
function wordForms(word: string): string[] {
  const w = word.toLowerCase();
  const forms = new Set<string>([w, `${w}s`, `${w}es`, `${w}ed`, `${w}d`, `${w}ing`, `${w}ly`]);
  const last = w[w.length - 1];
  if (last) {
    forms.add(`${w}${last}ed`);
    forms.add(`${w}${last}ing`);
  }
  if (w.endsWith("e")) forms.add(`${w.slice(0, -1)}ing`);
  if (w.endsWith("y")) {
    forms.add(`${w.slice(0, -1)}ies`);
    forms.add(`${w.slice(0, -1)}ied`);
  }
  // Uzunroq shakllar oldin: "ing" qo'shimchali variant "s" dan oldin tekshirilsin.
  return [...forms].sort((a, b) => b.length - a.length);
}

/** Gapdagi so'zni "_____" bilan almashtiradi; so'z topilmasa `null`. */
export function blankOut(sentence: string, word: string): string | null {
  const pattern = new RegExp(`\\b(?:${wordForms(word).map(escapeRegExp).join("|")})\\b`, "i");
  if (!pattern.test(sentence)) return null;
  return sentence.replace(pattern, "_____");
}

/** Ikki matn ko'rinishi bo'yicha bir xilmi (variantlar takrorlanmasligi uchun). */
function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function optionText(word: WordLite, kind: QuestionKind): string {
  return kind === "en_uz" ? word.translationUz : word.word;
}

/**
 * `target` uchun savol yaratadi. Noto'g'ri variantlar `pool` dan olinadi (maqbul: shu
 * darajadagi so'zlar). Yetarli noyob variant topilmasa `null` qaytadi.
 */
export function buildQuestion(
  target: WordLite,
  pool: readonly WordLite[],
  kind: QuestionKind,
  random: () => number = Math.random,
): BuiltQuestion | null {
  let effectiveKind = kind;
  let stem: string;

  if (effectiveKind === "cloze") {
    const blanked = blankOut(target.exampleSentence, target.word);
    if (blanked) {
      stem = blanked;
    } else {
      effectiveKind = "uz_en";
    }
  }

  if (effectiveKind === "en_uz") {
    stem = target.word;
  } else if (effectiveKind === "uz_en") {
    stem = target.translationUz;
  } else {
    stem = blankOut(target.exampleSentence, target.word) ?? target.exampleSentence;
  }

  const correctText = optionText(target, effectiveKind);
  const taken: string[] = [correctText];
  const distractors: WordLite[] = [];

  for (const candidate of shuffle(pool, random)) {
    if (candidate.id === target.id) continue;
    const text = optionText(candidate, effectiveKind);
    if (!text.trim() || taken.some((t) => sameText(t, text))) continue;
    taken.push(text);
    distractors.push(candidate);
    if (distractors.length === OPTION_COUNT - 1) break;
  }
  if (distractors.length < OPTION_COUNT - 1) return null;

  const options = shuffle([target, ...distractors], random).map((word) => ({
    wordId: word.id,
    text: optionText(word, effectiveKind),
  }));
  return {
    kind: effectiveKind,
    stem,
    options,
    correctIndex: options.findIndex((option) => option.wordId === target.id),
  };
}
