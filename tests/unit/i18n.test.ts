import { describe, expect, it } from "vitest";
import { getDictionary, uz } from "@/shared/i18n";

describe("getDictionary", () => {
  it("returns Uzbek dictionary by default", () => {
    const dict = getDictionary();
    expect(dict.appName).toBe("B2 Words");
    expect(dict.tabs.home).toBe("Bosh");
    expect(dict.tabs.study).toBe("O'rganish");
    expect(dict.tabs.stats).toBe("Statistika");
    expect(dict.tabs.profile).toBe("Profil");
  });

  it("falls back safely to Uzbek for unknown or unsupported locales", () => {
    expect(getDictionary("fr")).toEqual(uz);
    expect(getDictionary(null)).toEqual(uz);
    expect(getDictionary(undefined)).toEqual(uz);
  });
});
