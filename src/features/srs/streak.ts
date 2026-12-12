/**
 * Kunlik streak va "kun raqami" yordamchilari — sof funksiyalar.
 *
 * "Kun" foydalanuvchining mahalliy vaqti bo'yicha hisoblanadi. Mijoz `utcOffsetMin`
 * (UTC dan necha daqiqa oldinda; Toshkent = +300) yuboradi. Kun raqami = UNIX epoch dan
 * beri o'tgan mahalliy kunlar soni. Bazadagi `lastStudyDate` shu kunning UTC yarim tuni
 * sifatida saqlanadi (faqat sana ma'nosida).
 */

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export const MAX_STREAK_FREEZES = 3;
/** Har shuncha kunlik streak'da bitta "freeze" sovg'a qilinadi. */
export const FREEZE_REWARD_EVERY_DAYS = 7;

/** Mijozdan kelgan offset'ni xavfsiz oraliqqa (-14..+14 soat) keltiradi. */
export function clampUtcOffsetMin(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-840, Math.min(840, Math.trunc(value)));
}

export function localDayNumber(date: Date, utcOffsetMin: number): number {
  return Math.floor((date.getTime() + utcOffsetMin * MINUTE_MS) / DAY_MS);
}

/** Mahalliy kun boshlanishining haqiqiy (UTC) vaqti. */
export function startOfLocalDay(dayNumber: number, utcOffsetMin: number): Date {
  return new Date(dayNumber * DAY_MS - utcOffsetMin * MINUTE_MS);
}

/** `lastStudyDate` ustuniga yoziladigan qiymat (kun raqamining UTC yarim tuni). */
export function dayNumberToStoredDate(dayNumber: number): Date {
  return new Date(dayNumber * DAY_MS);
}

export function storedDateToDayNumber(date: Date | null): number | null {
  return date ? Math.floor(date.getTime() / DAY_MS) : null;
}

export interface StreakState {
  current: number;
  longest: number;
  freezes: number;
  lastStudyDay: number | null;
}

export interface StreakResult extends StreakState {
  /** Hech narsa o'zgarmadimi (bugun allaqachon hisoblangan). */
  changed: boolean;
  usedFreeze: boolean;
  earnedFreeze: boolean;
  /** Streak uzildi va 1 dan boshlandi. */
  wasReset: boolean;
}

/** Bugun mashq qilingani qayd etilganda streak holatini yangilaydi. */
export function applyStudyDay(state: StreakState, today: number): StreakResult {
  const unchanged: StreakResult = {
    ...state,
    changed: false,
    usedFreeze: false,
    earnedFreeze: false,
    wasReset: false,
  };

  if (state.lastStudyDay !== null && today <= state.lastStudyDay) {
    return unchanged;
  }

  let current: number;
  let freezes = state.freezes;
  let usedFreeze = false;
  let wasReset = false;

  if (state.lastStudyDay === null) {
    current = 1;
  } else {
    const gap = today - state.lastStudyDay;
    if (gap === 1) {
      current = state.current + 1;
    } else if (gap === 2 && freezes > 0) {
      // Bitta o'tkazib yuborilgan kunni freeze qoplaydi.
      current = state.current + 1;
      freezes -= 1;
      usedFreeze = true;
    } else {
      current = 1;
      wasReset = true;
    }
  }

  let earnedFreeze = false;
  if (!wasReset && current % FREEZE_REWARD_EVERY_DAYS === 0 && freezes < MAX_STREAK_FREEZES) {
    freezes += 1;
    earnedFreeze = true;
  }

  return {
    current,
    longest: Math.max(state.longest, current),
    freezes,
    lastStudyDay: today,
    changed: true,
    usedFreeze,
    earnedFreeze,
    wasReset,
  };
}
