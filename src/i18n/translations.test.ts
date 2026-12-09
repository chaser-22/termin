import { describe, expect, it } from "vitest";
import { allEnglish } from "./sources";
import { TABLES, keyOf } from "./translate";
import { TRANSLATED } from "./locales";

// Names, brands and words that are the same in every language
const SAME = new Set([
  "Termin", "min", "Online", "online", "Period", "Pilates", "Yoga", "Solo", "Marko", "Nemanja", "Lena", "Mia",
  "Adriatic", "Noir", "Bordeaux", "Olive", "Cobalt", "Rose", "Gold",
]);
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

describe("translations", () => {
  const english = allEnglish();
  for (const lang of TRANSLATED) {
    it(`${lang} covers the English text and keeps placeholders`, () => {
      const table = TABLES[lang];
      const missing = english.filter((en) => !(keyOf(en) in table) && !SAME.has(en));
      // A few chat lines in the demos are identical in some languages; allow a small margin
      expect(missing.length, missing.slice(0, 5).join(" | ")).toBeLessThan(25);
      for (const en of english) {
        const t = table[keyOf(en)];
        if (t) expect(placeholders(t), en).toBe(placeholders(en));
      }
    });
  }
});
