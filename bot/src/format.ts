import { InlineKeyboard } from "grammy";
import type { QuestionKind, QuestionOption } from "../../src/features/quiz/questions.js";
import type { PlacementLevel, PlacementResult } from "../../src/features/placement/placement.js";
import type { QuizWord } from "./quiz.js";
import { em } from "./emoji.js";

export function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const KIND_PROMPT: Record<QuestionKind, string> = {
  en_uz: "So'zning o'zbekcha tarjimasini tanlang",
  uz_en: "O'zbekcha so'zning inglizchasini tanlang",
  cloze: "Bo'sh joyga mos so'zni tanlang",
};

const LEVEL_NAMES: Record<PlacementLevel, string> = {
  A1: "Boshlang'ich",
  A2: "Elementar",
  B1: "O'rta",
  B2: "O'rta-yuqori",
};

function buttonLabel(text: string): string {
  return text.length > 58 ? `${text.slice(0, 55)}...` : text;
}

export function welcomeText(firstName: string, level: string | null): string {
  const greeting = `Salom, <b>${esc(firstName)}</b>! ${em("hello")}`;
  const about =
    `<blockquote>Bu CEFR (A1–B2) lug'at viktorinasi.\n` +
    `Savollar shu yerning o'zida, tugmalar orqali: ilova ochish shart emas.</blockquote>`;
  const status = level
    ? `<blockquote>${em("level")} Sizning darajangiz: <b>${esc(level)}</b>\nBoshlaymizmi?</blockquote>`
    : `<blockquote>${em("test")} Avval darajangizni aniqlaymiz (20 ta qisqa savol), shunda sizga mos so'zlar beriladi.</blockquote>`;
  return `${greeting}\n\n${about}\n${status}`;
}

export function welcomeKeyboard(
  hasLevel: boolean,
  appUrl?: string,
  isAdmin = false,
): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (hasLevel) {
    kb.text("▶️ Quiz", "qn").row();
    kb.text("📈 Statistika", "stats").text("⚙️ Sozlamalar", "settings").row();
    kb.text("📊 Darajani qayta aniqlash", "pt");
  } else {
    kb.text("📊 Darajani aniqlash", "pt").row();
    kb.text("▶️ Testsiz boshlash", "qn");
  }
  if (isAdmin) kb.row().text("🛠 Admin panel", "ad");
  if (appUrl) kb.row().webApp("📱 Ilovani ochish", `${appUrl}/app`);
  return kb;
}

export const MENU_BUTTON = "🏠 Menyu";

export const HELP_TEXT =
  `<b>Qanday ishlaydi</b>\n` +
  `/quiz: kunlik quiz (takrorlash + yangi so'zlar)\n` +
  `/start: menyu (statistika, sozlamalar, daraja testi)\n\n` +
  `Savollar tarjima, teskari tarjima va gapdagi bo'sh joy ko'rinishida keladi. ` +
  `Xato qilingan so'z ertaga qaytadi, to'g'ri bo'lsa oraliq kengayadi (SM-2).`;

// ---- Daraja aniqlash testi -------------------------------------------------------------

export function placementQuestionText(
  word: string,
  transcription: string | null,
  index: number,
  total: number,
): string {
  const ipa = transcription ? `\n<i>${esc(transcription)}</i>` : "";
  return `${em("test")} <b>Daraja testi</b>  ${index}/${total}\n\n<blockquote><b>${esc(word)}</b>${ipa}</blockquote>\nTarjimasini tanlang:`;
}

export function optionsKeyboard(
  prefix: "pa" | "qa",
  questionId: string,
  options: QuestionOption[],
  withSkip: boolean,
): InlineKeyboard {
  const kb = new InlineKeyboard();
  options.forEach((option, i) => {
    kb.text(buttonLabel(option.text), `${prefix}:${questionId}:${i}`).row();
  });
  if (withSkip) kb.text("🤷 Bilmayman", `${prefix}:${questionId}:-1`);
  return kb;
}

export function placementResultText(result: PlacementResult): string {
  const lines = (["A1", "A2", "B1", "B2"] as const).map((level) => {
    const t = result.byLevel[level];
    return t.total > 0 ? `${level}: ${t.correct}/${t.total}` : null;
  });
  return (
    `${em("level")} <b>Sizning darajangiz: ${result.level}</b> (${LEVEL_NAMES[result.level]})\n\n` +
    `To'g'ri javoblar: ${result.score}/${result.total}\n` +
    `${lines.filter(Boolean).join("  ·  ")}\n\n` +
    `Endi quiz shu darajadagi so'zlardan boshlanadi.`
  );
}

export const placementResultKeyboard = new InlineKeyboard()
  .text("▶️ Quizni boshlash", "qn")
  .text(MENU_BUTTON, "menu");

// ---- Kunlik quiz -----------------------------------------------------------------------

export function quizQuestionText(kind: QuestionKind, stem: string, word: QuizWord, isNew: boolean) {
  const badge = isNew ? `${em("new")} Yangi so'z` : `${em("repeat")} Takrorlash`;
  const ipa = kind === "en_uz" && word.transcription ? `\n<i>${esc(word.transcription)}</i>` : "";
  return `${badge}  ·  ${esc(word.deck.level)}\n\n<blockquote><b>${esc(stem)}</b>${ipa}</blockquote>\n${KIND_PROMPT[kind]}:`;
}

export function quizResultText(params: {
  correct: boolean;
  word: QuizWord;
  correctText: string;
  intervalDays: number;
  streak: number;
  streakChanged: boolean;
  usedFreeze: boolean;
  earnedFreeze: boolean;
}): string {
  const { word } = params;
  const head = params.correct
    ? `${em("correct")} <b>To'g'ri!</b>`
    : `${em("wrong")} <b>Noto'g'ri.</b> To'g'ri javob: <b>${esc(params.correctText)}</b>`;
  const ipa = word.transcription ? `  <i>${esc(word.transcription)}</i>` : "";
  const next = params.correct
    ? `Keyingi takrorlash: ${params.intervalDays} kundan keyin.`
    : "Bu so'z ertaga qayta so'raladi.";
  let streakLine = "";
  if (params.streakChanged) {
    streakLine = `\n${em("streak")} Streak: <b>${params.streak}</b> kun`;
    if (params.usedFreeze) streakLine += ` (freeze ishlatildi ${em("freeze")})`;
    if (params.earnedFreeze) streakLine += `  +1 freeze ${em("freeze")}`;
  }
  return (
    `${head}\n\n` +
    `<blockquote><b>${esc(word.word)}</b>${ipa}: ${esc(word.translationUz)}\n` +
    `<i>${esc(word.definitionEn)}</i></blockquote>\n` +
    `<blockquote>“${esc(word.exampleSentence)}”\n${esc(word.exampleTranslationUz)}</blockquote>\n` +
    `${next}${streakLine}`
  );
}

export function quizResultKeyboard(wordId: string): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔊 Talaffuz", `snd:${wordId}`)
    .text("Keyingi ▶️", "qn")
    .row()
    .text(MENU_BUTTON, "menu");
}

export function quizDoneText(reason: "goal" | "empty", streak: number): string {
  const streakLine = streak > 0 ? `\n${em("streak")} Streak: <b>${streak}</b> kun` : "";
  return reason === "goal"
    ? `${em("done")} <b>Bugungi reja bajarildi!</b>${streakLine}\n\nErtaga yangi takrorlashlar kutadi. Ko'proq so'z o'rganmoqchi bo'lsangiz, Menyu → Sozlamalar bo'limida kunlik maqsadni oshiring.`
    : `${em("clap")} Hozircha takrorlash kerak so'z qolmadi.${streakLine}\n\nYangi so'zlar tugagan bo'lishi mumkin: admin yangi lug'at qo'shganda davom etasiz.`;
}

export const quizDoneKeyboard = new InlineKeyboard()
  .text("📈 Statistika", "stats")
  .text(MENU_BUTTON, "menu");

// ---- Statistika va sozlamalar ---------------------------------------------------------

export function statsText(params: {
  level: string | null;
  streak: number;
  longest: number;
  started: number;
  mastered: number;
  due: number;
  accuracy: number | null;
}): string {
  return (
    `${em("stats")} <b>Statistika</b>\n\n` +
    `Daraja: <b>${params.level ?? "aniqlanmagan"}</b>\n` +
    `${em("streak")} Streak: <b>${params.streak}</b> kun (rekord: ${params.longest})\n` +
    `${em("book")} O'rganilayotgan so'zlar: <b>${params.started}</b>\n` +
    `${em("trophy")} Mustahkam o'zlashtirilgan: <b>${params.mastered}</b>\n` +
    `${em("clock")} Hozir takrorlash kerak: <b>${params.due}</b>\n` +
    `${em("target")} Oxirgi 7 kun aniqligi: <b>${params.accuracy === null ? "-" : `${params.accuracy}%`}</b>`
  );
}

export const GOAL_OPTIONS = [5, 10, 15, 20];
export const HOUR_OPTIONS = [7, 9, 12, 18, 20, 22];

export function settingsText(goal: number, remindersOn: boolean, localHour: number): string {
  return (
    `${em("settings")} <b>Sozlamalar</b>\n\n` +
    `Kunlik yangi so'zlar: <b>${goal}</b>\n` +
    `Eslatma: <b>${remindersOn ? `yoqilgan, soat ${String(localHour).padStart(2, "0")}:00` : "o'chirilgan"}</b>`
  );
}

export function settingsKeyboard(goal: number, remindersOn: boolean, localHour: number) {
  const kb = new InlineKeyboard();
  kb.text("Kunlik so'zlar:", "noop");
  for (const option of GOAL_OPTIONS) {
    kb.text(option === goal ? `✅ ${option}` : String(option), `sg:${option}`);
  }
  kb.row();
  kb.text(
    remindersOn ? "🔕 Eslatmani o'chirish" : "🔔 Eslatmani yoqish",
    `sr:${remindersOn ? "off" : "on"}`,
  );
  kb.row().text("Eslatma soati:", "noop");
  HOUR_OPTIONS.forEach((hour, i) => {
    kb.text(hour === localHour && remindersOn ? `✅ ${hour}:00` : `${hour}:00`, `sh:${hour}`);
    if (i === 2) kb.row();
  });
  kb.row().text(MENU_BUTTON, "menu");
  return kb;
}
