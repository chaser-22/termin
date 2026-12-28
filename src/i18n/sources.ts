// Every English text that needs a translation, gathered from all the places text lives.
// Used by the i18n test and by `npx tsx scripts/i18n-todo.ts <code>`.
import { DICTS } from "./dict";
import { englishStrings } from "./translate";
import { FEATURES } from "@/app/features";
import { HOME_MORE } from "@/app/homeEnd";
import { PRIVACY } from "@/app/privacy/content";
import { VERTICALS } from "@/lib/verticals";
import { INDUSTRY_PAGES, PAGE_TEXT } from "@/lib/industryPages";
import { SERVICE_TEMPLATES, RESOURCE_NAMES } from "@/lib/templates";
import { BRANDS } from "@/lib/brand";
import { PLANS, PERIOD_NAMES } from "@/lib/plans";
import { OWN, SOCIAL, DEMO_COLS } from "@/app/demoData";
import { TERMS_FOR_TEST } from "@/lib/terms";

export function allEnglish(): string[] {
  const out = new Set<string>();
  for (const tree of [DICTS.en, FEATURES.en, HOME_MORE.en, PRIVACY.en]) englishStrings(tree, out);
  for (const tree of [VERTICALS, INDUSTRY_PAGES, PAGE_TEXT, SERVICE_TEMPLATES, RESOURCE_NAMES, BRANDS, PLANS, PERIOD_NAMES, OWN, SOCIAL, DEMO_COLS, TERMS_FOR_TEST]) englishStrings(tree, out, true);
  // Colours, paths and the like are not text for people
  return [...out].filter((s) => !/^#[0-9a-f]{3,8}$/i.test(s) && !s.startsWith("/"));
}
