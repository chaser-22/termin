import { describe, expect, it } from "vitest";
import { INDUSTRY_PAGES } from "./industryPages";
import { VERTICALS } from "./verticals";

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

describe("industry pages", () => {
  it("has one entry per industry", () => {
    expect(Object.keys(INDUSTRY_PAGES).sort()).toEqual(VERTICALS.map((v) => v.slug).sort());
  });

  it.each(Object.entries(INDUSTRY_PAGES))("%s: the example calendar holds together", (_slug, { day, notice }) => {
    // the email is about a booking that is on the calendar (classes have no single client)
    const booked = day.bookings.find((b) => b.col === notice.col && b.start === notice.time);
    expect([notice.client, ""]).toContain(booked?.client);
    // nothing overlaps
    for (const col of [0, 1]) {
      const spans = day.bookings.filter((b) => b.col === col).map((b) => [mins(b.start), mins(b.start) + b.min]);
      spans.forEach(([from], i) => expect(from).toBeGreaterThanOrEqual(i ? spans[i - 1][1] : 0));
    }
  });
});
