import { describe, expect, it } from "vitest";
import { INDUSTRY_PAGES } from "./industryPages";
import { VERTICALS } from "./verticals";

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

describe("industry pages", () => {
  it("has one entry per industry", () => {
    expect(Object.keys(INDUSTRY_PAGES).sort()).toEqual(VERTICALS.map((v) => v.slug).sort());
  });

  it.each(Object.entries(INDUSTRY_PAGES))("%s: the mock day holds together", (_slug, { day }) => {
    const { bookings, walkIn, breaks, online, cancelled } = day;
    // the emails name the same client as the calendar block they point to (classes have no single client)
    for (const e of [online, cancelled]) expect([e.who, ""]).toContain(bookings[e.at].client);
    // nothing overlaps or falls outside the calendar
    for (const col of [0, 1]) {
      const spans = [
        ...[...bookings, ...(walkIn.replaces === undefined ? [walkIn] : [])].filter((b) => b.col === col).map((b) => [mins(b.start), mins(b.start) + b.min]),
        ...breaks.filter((b) => b.col === col).map((b) => [mins(b.start), mins(b.end)]),
      ].sort((a, b) => a[0] - b[0]);
      spans.forEach(([from, to], i) => {
        expect(from).toBeGreaterThanOrEqual(i ? spans[i - 1][1] : day.hours[0] * 60);
        expect(to).toBeLessThanOrEqual(day.hours[1] * 60);
      });
    }
  });
});
