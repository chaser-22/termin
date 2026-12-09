// Lists the English texts a language still lacks, as "key<TAB>English", ready to translate.
//   npx tsx scripts/i18n-todo.ts de
import { allEnglish } from "../src/i18n/sources";
import { TABLES, keyOf } from "../src/i18n/translate";

const lang = process.argv[2] as keyof typeof TABLES;
if (!TABLES[lang]) {
  console.log(`Usage: tsx scripts/i18n-todo.ts <${Object.keys(TABLES).join("|")}>`);
  process.exit(1);
}
const all = allEnglish();
const keys = new Map<string, string>();
for (const en of all) {
  const k = keyOf(en);
  if (keys.has(k) && keys.get(k) !== en) throw new Error(`Key clash: ${en} / ${keys.get(k)}`);
  keys.set(k, en);
}
const missing = [...keys].filter(([k]) => !(k in TABLES[lang]));
if (process.argv[3] === "--count") console.log(`${lang}: ${missing.length} of ${keys.size} missing`);
else for (const [k, en] of missing) console.log(`${k}\t${en.replace(/\n/g, "\n")}`);
