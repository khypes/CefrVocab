import { describe, expect, it } from "vitest";
import {
  OPTION_COUNT,
  blankOut,
  buildQuestion,
  pickKind,
  type WordLite,
} from "@/features/quiz/questions";

function word(id: string, w: string, uz: string, sentence = `I like the ${w}.`): WordLite {
  return { id, word: w, translationUz: uz, exampleSentence: sentence };
}

const pool: WordLite[] = [
  word("1", "apple", "olma"),
  word("2", "book", "kitob"),
  word("3", "water", "suv"),
  word("4", "house", "uy"),
  word("5", "road", "yo'l"),
];

describe("pickKind", () => {
  it("makes questions harder as repetitions grow", () => {
    expect(pickKind(0, true)).toBe("en_uz");
    expect(pickKind(1, true)).toBe("en_uz");
    expect(pickKind(2, true)).toBe("uz_en");
    expect(pickKind(4, true)).toBe("cloze");
    expect(pickKind(4, false)).toBe("uz_en");
  });
});

describe("blankOut", () => {
  it("blanks the word and simple inflections", () => {
    expect(blankOut("She decided to leave.", "decide")).toBe("She _____ to leave.");
    expect(blankOut("He is running fast.", "run")).toBe("He is _____ fast.");
    expect(blankOut("They studied hard.", "study")).toBe("They _____ hard.");
    expect(blankOut("I love apples.", "apple")).toBe("I love _____.");
  });

  it("returns null when the word does not occur", () => {
    expect(blankOut("Nothing here.", "apple")).toBe(null);
  });

  it("does not blank part of another word", () => {
    expect(blankOut("The cat sat.", "at")).toBe(null);
  });
});

describe("buildQuestion", () => {
  it("builds an en->uz question with the right answer included once", () => {
    const q = buildQuestion(pool[0], pool, "en_uz", () => 0.4);
    expect(q === null).toBe(false);
    expect(q!.stem).toBe("apple");
    expect(q!.options).toHaveLength(OPTION_COUNT);
    expect(q!.options[q!.correctIndex].text).toBe("olma");
    expect(new Set(q!.options.map((o) => o.text)).size).toBe(OPTION_COUNT);
  });

  it("builds uz->en with English options", () => {
    const q = buildQuestion(pool[1], pool, "uz_en", () => 0.2);
    expect(q!.stem).toBe("kitob");
    expect(q!.options[q!.correctIndex].text).toBe("book");
  });

  it("builds a cloze question and falls back when the word is not in the sentence", () => {
    const ok = buildQuestion(pool[0], pool, "cloze", () => 0.5);
    expect(ok!.kind).toBe("cloze");
    expect(ok!.stem).toBe("I like the _____.");

    const noMatch = [word("9", "tree", "daraxt", "Nothing relevant here."), ...pool];
    const fallback = buildQuestion(noMatch[0], noMatch, "cloze", () => 0.5);
    expect(fallback!.kind).toBe("uz_en");
  });

  it("skips distractors with the same text and returns null when there are too few", () => {
    const dup = [word("1", "apple", "olma"), word("2", "apples", "olma"), word("3", "pear", "nok")];
    expect(buildQuestion(dup[0], dup, "en_uz", () => 0.5)).toBe(null);
  });
});
