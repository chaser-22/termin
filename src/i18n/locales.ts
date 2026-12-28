// The languages the site speaks. `me` and `en` are written by hand; the rest are
// translated from English into lang/<code>.ts (see translate.ts).
export const LOCALES = ["me", "en", "de", "it", "ru", "sq", "sr", "bs", "hr"] as const;
export type Locale = (typeof LOCALES)[number];

/** Languages without hand-written text: filled in from lang/<code>.ts */
export const TRANSLATED = LOCALES.filter((l) => l !== "me" && l !== "en") as Exclude<Locale, "me" | "en">[];

/** Each language in its own words, and the short code for the switch */
export const LOCALE_INFO: Record<Locale, { name: string; short: string; tag: string }> = {
  me: { name: "Crnogorski", short: "MNE", tag: "sr-Latn-ME" },
  en: { name: "English", short: "EN", tag: "en" },
  de: { name: "Deutsch", short: "DE", tag: "de" },
  it: { name: "Italiano", short: "IT", tag: "it" },
  ru: { name: "Русский", short: "RU", tag: "ru" },
  sq: { name: "Shqip", short: "SQ", tag: "sq" },
  sr: { name: "Srpski", short: "SR", tag: "sr-Latn-RS" },
  bs: { name: "Bosanski", short: "BS", tag: "bs" },
  hr: { name: "Hrvatski", short: "HR", tag: "hr" },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Languages that write a day number with a dot after it: "9. decembar" */
const DOT_AFTER_DAY: Locale[] = ["me", "sr", "bs", "hr", "de"];
export const dayDot = (locale: string): string => (DOT_AFTER_DAY.includes(locale as Locale) ? "." : "");
