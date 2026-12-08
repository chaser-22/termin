// The animated client/owner demo, fed the same way on the homepage carousel and on
// each industry page (/za/<slug>), so both always show the same story.
import type { Dict, Locale } from "@/i18n/dict";
import type { Vertical } from "@/lib/verticals";
import { slugify } from "@/lib/slug";
import type { CarouselCard, Labels } from "./IndustryCarousel";

/** The two columns of the owner's calendar: staff, rooms, courts */
const DEMO_COLS: Record<string, Record<Locale, [string, string]>> = {
  nokti: { me: ["Lena", "Mia"], en: ["Lena", "Mia"] },
  berbernice: { me: ["Marko", "Nemanja"], en: ["Marko", "Nemanja"] },
  masaza: { me: ["Soba 1", "Soba 2"], en: ["Room 1", "Room 2"] },
  stomatolozi: { me: ["Ordinacija 1", "Ordinacija 2"], en: ["Room 1", "Room 2"] },
  fitness: { me: ["Sala 1", "Sala 2"], en: ["Studio 1", "Studio 2"] },
  tereni: { me: ["Teren 1", "Teren 2"], en: ["Court 1", "Court 2"] },
  iznajmljivanje: { me: ["Bicikli", "Kajaci"], en: ["Bikes", "Kayaks"] },
};

export function demoColumns(v: Vertical, locale: Locale): [string, string] {
  return DEMO_COLS[v.slug]?.[locale] ?? ["", ""];
}

export function demoPreview(v: Vertical, locale: Locale): NonNullable<CarouselCard["preview"]> {
  return {
    initial: v.mock.initial,
    name: v.mock.name,
    typeLabel: v.mock.typeLabel[locale],
    items: v.mock.items.slice(0, 4).map((it) => ({ name: it.name[locale], meta: it.meta, price: it.price, left: it.left })),
    nextFree: { day: v.mock.pill.day[locale], time: v.mock.pill.time },
    arrive: {
      bio2: locale === "me" ? "Zakažite termin online ↓" : "Book your appointment online ↓",
      follow: locale === "me" ? "Prati" : "Follow",
      message: locale === "me" ? "Poruka" : "Message",
      caption: v.arrive.caption[locale],
      link: `termin.me/${slugify(v.mock.name)}`,
    },
    cols: demoColumns(v, locale),
  };
}

export function demoLabels(t: Dict): Labels {
  const h = t.home;
  return {
    pickService: h.pickService,
    now: h.now,
    pickClass: h.pickClass,
    example: h.example,
    nextFree: t.book.nextFree,
    open: h.seeHow,
    prev: h.prev,
    next: h.next,
    swipeHint: h.swipeHint,
    placesLeft: t.book.placesLeft,
    booked: h.booked,
    newBooking: h.newBooking,
    yourCalendar: h.yourCalendar,
    ownerSees: h.ownerSees,
    busy: h.busy,
    clientSide: h.clientSide,
    ownerSide: h.ownerSide,
    confirm: h.confirm,
    today: t.common.today,
  };
}
