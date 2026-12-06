import { describe, expect, it } from "vitest";
import { parsePriceList } from "./priceList";
import { periodRange } from "./plans";

describe("parsePriceList", () => {
  it("reads the usual Instagram price list formats", () => {
    const text = `CJENOVNIK
💈 Muško šišanje ........ 10€
- Šišanje i brada - 15 eur (45 min)
• Uređivanje brade 5e
Dječije šišanje: 7 €
Feniranje ...... 12`;
    expect(parsePriceList(text, "barber")).toEqual([
      { name: "Muško šišanje", minutes: 30, priceCents: 1000 },
      { name: "Šišanje i brada", minutes: 45, priceCents: 1500 },
      { name: "Uređivanje brade", minutes: 15, priceCents: 500 },
      { name: "Dječije šišanje", minutes: 20, priceCents: 700 },
      { name: "Feniranje", minutes: 30, priceCents: 1200 },
    ]);
  });

  it("reads durations in hours, minutes and the ' mark, never as a price", () => {
    const out = parsePriceList(`Nadogradnja 1h30 35€\nGel lak 60 min 20€\nKorekcija 45' 25e\nRelaks masaža 1h 35 €`, "nails");
    expect(out.map((s) => [s.name, s.minutes, s.priceCents])).toEqual([
      ["Nadogradnja", 90, 3500],
      ["Gel lak", 60, 2000],
      ["Korekcija", 45, 2500],
      ["Relaks masaža", 60, 3500],
    ]);
  });

  it("takes the lower end of a range and keeps decimals", () => {
    expect(parsePriceList(`Farbanje 40-60€\nPramenovi od 59,90 €`, "salon")).toEqual([
      { name: "Farbanje", minutes: 90, priceCents: 4000 },
      { name: "Pramenovi", minutes: 120, priceCents: 5990 },
    ]);
  });

  it("skips headings, sentences and duplicates, and tidies capitals", () => {
    const out = parsePriceList(`USLUGE:\nZakažite na 067 123 456\nMANIKIR 15€\nManikir 15€\n\nPedikir 20€`, "nails");
    expect(out.map((s) => s.name)).toEqual(["Manikir", "Pedikir"]);
  });

  it("falls back to the business type's usual length", () => {
    expect(parsePriceList("Tretman lica 35€", "beauty")[0].minutes).toBe(60);
    expect(parsePriceList("Nešto posebno 10€", "other")[0].minutes).toBe(30);
  });
});

describe("periodRange", () => {
  it("adds a year or a quarter", () => {
    const from = new Date("2027-01-15T10:00:00Z");
    expect(periodRange("year", from).end.toISOString().slice(0, 10)).toBe("2028-01-15");
    expect(periodRange("quarter", from).end.toISOString().slice(0, 10)).toBe("2027-04-15");
  });

  it("sells the current season, or next year's once it's over", () => {
    expect(periodRange("season", new Date("2027-03-10T00:00:00Z")).start.toISOString().slice(0, 10)).toBe("2027-04-01");
    expect(periodRange("season", new Date("2027-06-10T00:00:00Z")).end.toISOString().slice(0, 10)).toBe("2027-10-31");
    expect(periodRange("season", new Date("2027-11-02T00:00:00Z")).start.toISOString().slice(0, 10)).toBe("2028-04-01");
  });
});
