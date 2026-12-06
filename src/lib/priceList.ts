// Turns a price list pasted from Instagram or a website into services, for the
// founder's demo-page generator. Plain rules, no AI: it reads lines like
//   "Šišanje i brada ...... 15€"   "Gel lak - 20 eur (60 min)"   "MANIKIR 15e 45'"
// and anything it can't read is simply left out, to be fixed in the preview.
import type { BusinessType } from "@/db/schema";
import { SERVICE_TEMPLATES } from "./templates";

export type ParsedService = { name: string; minutes: number; priceCents: number | null };

/** Typical length when a line doesn't say */
const DEFAULT_MINUTES: Record<BusinessType, number> = {
  barber: 30, salon: 45, nails: 60, beauty: 45, massage: 60, dentist: 30, clinic: 30, fitness: 60, court: 60, rental: 60, other: 30,
};

const PRICE = /(?:€\s*(\d{1,4}(?:[.,]\d{1,2})?))|(?:(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|eur(?:a|o)?\b|e\b|km\b))/i;
const RANGE_PRICE = /(\d{1,4})\s*[-–]\s*\d{1,4}\s*(?:€|eur|e\b)/i;
// "1h30" or "1h 30min" – but not "1h 35 €", where 35 is the price
const HOURS_MINUTES = /(\d)\s*h(?:(\d{2})|\s+(\d{1,2})\s*min)/i;
const HOURS = /(\d(?:[.,]5)?)\s*(?:h\b|sat[ai]?\b|hour)/i;
const MINUTES = /(\d{1,3})\s*(?:min(?:uta|ute)?\b|'|m\b)/i;
// "Feniranje ...... 12": a bare number after dots, a colon or a dash
const TRAILING_NUMBER = /(?:\.{2,}|[:\-–|])\s*(\d{1,4}(?:[.,]\d{1,2})?)\s*$/;
// Phone numbers and dates are not prices
const TOO_MANY_DIGITS = /(?:\d[\s/-]?){7,}/;

const roundTo5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const toCents = (s: string) => Math.round(Number(s.replace(",", ".")) * 100);

/** Words that only mark a section, not a service */
const HEADER = /^(cjenovnik|cenovnik|price ?list|usluge|services|akcija|novo|tretmani|muškarci|žene|muski|zenski|ženski|muški|djeca)\b[:\s]*$/i;

export function parsePriceList(text: string, type: BusinessType): ParsedService[] {
  const fallback = DEFAULT_MINUTES[type];
  const templates = SERVICE_TEMPLATES[type];
  const out: ParsedService[] = [];
  const seen = new Set<string>();

  for (const raw of text.split(/\r?\n/)) {
    // Bullets, numbering and emoji at the start
    let line = raw.replace(/^[\s\-–•*·>✓✔️✨💅💇‍♀️💈🔹🔸▪️◾️\d]+[.)]?\s+(?=\D)/u, "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ").trim();
    if (!line || !/\p{L}/u.test(line) || HEADER.test(line) || TOO_MANY_DIGITS.test(line)) continue;

    // Duration first, so "60 min" is never read as a price
    let minutes: number | null = null;
    let m = HOURS_MINUTES.exec(line);
    if (m) {
      minutes = Number(m[1]) * 60 + Number(m[2] ?? m[3]);
      line = line.replace(m[0], " ");
    } else if ((m = HOURS.exec(line))) {
      minutes = Number(m[1].replace(",", ".")) * 60;
      line = line.replace(m[0], " ");
    } else if ((m = MINUTES.exec(line))) {
      minutes = Number(m[1]);
      line = line.replace(m[0], " ");
    }

    let priceCents: number | null = null;
    if ((m = RANGE_PRICE.exec(line))) {
      priceCents = toCents(m[1]);
      line = line.replace(m[0], " ");
    } else if ((m = PRICE.exec(line))) {
      priceCents = toCents(m[1] ?? m[2]);
      line = line.replace(m[0], " ");
    } else if ((m = TRAILING_NUMBER.exec(line))) {
      // "Feniranje ........ 12" – a bare number at the end after a separator
      priceCents = toCents(m[1]);
      line = line.replace(m[0], " ");
    }

    const name = line
      .replace(/\b(od|from|cijena|cena|price)\b\s*$/i, "")
      .replace(/[()[\]]/g, " ")
      .replace(/[.·…_|:=]{2,}/g, " ")
      .replace(/\s[-–—:|/]+\s/g, " ")
      .replace(/^[\s\-–—:|/.,+]+|[\s\-–—:|/.,+]+$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    // A line with neither price nor length is a heading or a sentence, not a service
    if (name.length < 2 || name.length > 80 || (priceCents === null && minutes === null)) continue;

    const pretty = name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name.charAt(0).toUpperCase() + name.slice(1);
    const key = pretty.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    // No length given: borrow one from a starter service with a similar name
    // (the one sharing the most words: "Dječije šišanje" is the kids' cut, not "Šišanje i brada")
    if (minutes === null) {
      const words = (s: string) => s.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
      let best = { score: 0, minutes: fallback };
      for (const tpl of templates) {
        const score = words(tpl.me).filter((w) => key.includes(w)).length;
        if (score > best.score) best = { score, minutes: tpl.minutes };
      }
      minutes = best.minutes;
    }
    out.push({ name: pretty, minutes: Math.min(600, roundTo5(minutes)), priceCents: priceCents !== null && priceCents < 1_000_000 ? priceCents : null });
    if (out.length >= 40) break;
  }
  return out;
}
