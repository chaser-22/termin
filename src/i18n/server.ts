import "server-only";
import { headers } from "next/headers";
import { readCookie } from "@/lib/server/cookies";
import { DICTS, isLocale, type Locale } from "./dict";

// The browser's language, matched to ours. Montenegrin is the default for the region,
// English for everyone else. Serbian, Bosnian and Croatian speakers get their own.
const FROM_BROWSER: [string, Locale][] = [["sr-me", "me"], ["cnr", "me"], ["me", "me"], ["sr", "sr"], ["bs", "bs"], ["hr", "hr"], ["sh", "me"], ["de", "de"], ["it", "it"], ["ru", "ru"], ["sq", "sq"], ["en", "en"]];

export async function getLocale(): Promise<Locale> {
  const fromCookie = await readCookie("lang");
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  const first = accept.split(",")[0]?.trim().toLowerCase() ?? "";
  if (!first) return "me";
  return FROM_BROWSER.find(([prefix]) => first.startsWith(prefix))?.[1] ?? "en";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: DICTS[locale] };
}
