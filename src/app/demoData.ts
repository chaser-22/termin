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

export function demoPreview(v: Vertical, locale: Locale): CarouselCard["preview"] {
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
    // nail studios and barbers book a person; the others a room, court or piece of gear
    byResource: !["nokti", "berbernice"].includes(v.slug),
  };
}

/** The "your business" card: the same story with a business and services anyone can read as theirs */
export function ownPreview(locale: Locale): CarouselCard["preview"] {
  const me = locale === "me";
  const name = me ? "Vaš biznis" : "Your business";
  return {
    initial: "V",
    name,
    typeLabel: me ? "Vaša djelatnost · Vaš grad" : "Your trade · Your town",
    items: [
      { name: me ? "Vaša usluga" : "Your service", meta: "30 min", price: "15 €" },
      { name: me ? "Duži termin" : "Longer visit", meta: "60 min", price: "25 €" },
      { name: me ? "Konsultacija" : "Consultation", meta: "15 min" },
      { name: me ? "Kontrola" : "Follow-up", meta: "20 min" },
    ],
    nextFree: { day: me ? "Danas" : "Today", time: "10:00" },
    arrive: {
      bio2: me ? "Zakažite termin online ↓" : "Book your appointment online ↓",
      follow: me ? "Prati" : "Follow",
      message: me ? "Poruka" : "Message",
      caption: "",
      link: `termin.me/${slugify(name)}`,
    },
    cols: me ? ["Osoba 1", "Osoba 2"] : ["Person 1", "Person 2"],
    byResource: false,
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
    confirm: t.book.confirm.split(" ")[0],
    chooseService: t.book.chooseService,
    chooseStaff: t.book.chooseStaff,
    chooseResource: t.book.chooseResource,
    anyStaff: t.book.anyStaff,
    anyResource: t.book.anyResource,
    chooseTime: t.book.chooseTime,
    yourDetails: t.book.yourDetails,
    name: t.book.name,
    phone: t.book.phone,
    email: t.book.email,
    emailHint: t.book.emailHint,
    note: t.book.note,
    priceOnRequest: t.common.priceOnRequest,
    days: h.demoDays,
    confirmedTitle: t.booking.confirmedTitle,
    seeYou: t.booking.seeYou,
    bookedService: t.booking.service,
    bookedWhen: t.booking.when,
    bookedStaff: t.booking.staff,
    bookedReserved: t.booking.reserved,
    addToCalendar: t.booking.addToCalendar,
    cancelBooking: t.booking.cancelBooking,
    today: t.common.today,
  };
}
