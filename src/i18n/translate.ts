import { TRANSLATED, type Locale } from "./locales";
import de from "./lang/de";
import it from "./lang/it";
import ru from "./lang/ru";
import sq from "./lang/sq";
import sr from "./lang/sr";
import bs from "./lang/bs";
import hr from "./lang/hr";

// How the extra languages work: all text is written in Montenegrin and English.
// Every other language is a table from a short fingerprint of the English text to
// the translation, so editing an English sentence never shifts other entries; the
// edited one just falls back to English until it is retranslated (the i18n test
// and `npx tsx scripts/i18n-todo.ts <code>` list what is missing).

export type Table = Record<string, string>;
export const TABLES: Record<Exclude<Locale, "me" | "en">, Table> = { de, it, ru, sq, sr, bs, hr };

/** Text written by hand: Montenegrin and English only */
export type Two = { me: string; en: string };
export type Text = Record<Locale, string>;
/** The same shape as T, with every Text replaced by the two written languages */
export type Authored<T> = T extends Text ? Two : T extends Record<Locale, string[]> ? { me: string[]; en: string[] } : T extends string ? T : T extends (infer U)[] ? Authored<U>[] : T extends object ? { [K in keyof T]: Authored<T[K]> } : T;

/** 32-bit FNV-1a of the English text, in hex */
export function keyOf(en: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < en.length; i++) {
    h ^= en.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function translate(en: string, lang: Exclude<Locale, "me" | "en">): string {
  return TABLES[lang][keyOf(en)] ?? en;
}

/** A copy of a tree of text (an English dictionary, say) in another language */
export function translateTree<T>(tree: T, lang: Exclude<Locale, "me" | "en">): T {
  if (typeof tree === "string") return translate(tree, lang) as T;
  if (Array.isArray(tree)) return tree.map((x) => translateTree(x, lang)) as T;
  // "kind" fields name things in code (a tile's icon), they are not text
  if (tree && typeof tree === "object") return Object.fromEntries(Object.entries(tree).map(([k, v]) => [k, k === "kind" ? v : translateTree(v, lang)])) as T;
  return tree;
}

const isTwo = (x: unknown): x is Two => !!x && typeof x === "object" && typeof (x as Two).me === "string" && typeof (x as Two).en === "string";
type TwoList = { me: string[]; en: string[] };
const isTwoList = (x: unknown): x is TwoList => !!x && typeof x === "object" && Array.isArray((x as TwoList).me) && Array.isArray((x as TwoList).en);

/** Adds the translated languages to every { me, en } in a tree of content */
export function localize<T>(tree: Authored<T>): T {
  const walk = (x: unknown): unknown => {
    if (isTwo(x)) {
      const out: Record<string, string> = { me: x.me, en: x.en };
      for (const l of TRANSLATED) out[l] = translate(x.en, l);
      return out;
    }
    if (isTwoList(x)) {
      const out: Record<string, string[]> = { me: x.me, en: x.en };
      for (const l of TRANSLATED) out[l] = x.en.map((s) => translate(s, l));
      return out;
    }
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)]));
    return x;
  };
  return walk(tree) as T;
}

/** Everything in an English-written tree that needs a translation, for the todo script and the test.
 *  onlyTwo: just the { me, en } pairs (content files also hold slugs, colours and names that are not text) */
export function englishStrings(tree: unknown, out: Set<string> = new Set(), onlyTwo = false): Set<string> {
  if (typeof tree === "string") {
    if (!onlyTwo && /\p{L}/u.test(tree)) out.add(tree);
  } else if (Array.isArray(tree)) tree.forEach((x) => englishStrings(x, out, onlyTwo));
  else if (tree && typeof tree === "object") {
    if (isTwo(tree) || isTwoList(tree)) englishStrings(tree.en, out, false);
    else
      for (const [k, v] of Object.entries(tree)) if (k !== "kind") englishStrings(v, out, onlyTwo);
  }
  return out;
}

/** A whole structure written in Montenegrin and English, extended to every language */
export function extend<T>(two: { me: T; en: T }): Record<Locale, T> {
  const out: Partial<Record<Locale, T>> = { me: two.me, en: two.en };
  for (const l of TRANSLATED) out[l] = translateTree(two.en, l);
  return out as Record<Locale, T>;
}
