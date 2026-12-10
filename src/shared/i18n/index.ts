import type { Dictionary, Locale } from "./types";
import { uz } from "./uz";

const DICTIONARIES: Record<Locale, Dictionary> = {
  uz,
  // Future locales can override keys cleanly while falling back to uz
  ru: uz,
  en: uz,
};

/**
 * Returns the UI dictionary for the requested locale with safe fallback to Uzbek.
 */
export function getDictionary(locale?: string | null): Dictionary {
  if (locale === "ru" || locale === "en" || locale === "uz") {
    return DICTIONARIES[locale];
  }
  return uz;
}

export { uz };
export type { Dictionary, Locale };
