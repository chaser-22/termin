// The animated client/owner demo, fed the same way on the homepage carousel and on
// each industry page (/za/<slug>), so both always show the same story.
import type { Dict, Locale } from "@/i18n/dict";
import { localize, type Text } from "@/i18n/translate";
import type { Vertical } from "@/lib/verticals";
import { slugify } from "@/lib/slug";
import type { CarouselCard, Labels } from "./IndustryCarousel";

export const SOCIAL = localize<Record<"bio2" | "follow" | "message", Text>>({
  bio2: { me: "Zakažite termin online ↓", en: "Book your appointment online ↓" },
  follow: { me: "Prati", en: "Follow" },
  message: { me: "Poruka", en: "Message" },
});

export const OWN = localize<Record<"name" | "type" | "service" | "longer" | "consult" | "followUp" | "today" | "p1" | "p2", Text>>({
  name: { me: "Vaš biznis", en: "Your business" },
  type: { me: "Vaša djelatnost · Vaš grad", en: "Your trade · Your town" },
  service: { me: "Vaša usluga", en: "Your service" },
  longer: { me: "Duži termin", en: "Longer visit" },
  consult: { me: "Konsultacija", en: "Consultation" },
  followUp: { me: "Kontrola", en: "Follow-up" },
  today: { me: "Danas", en: "Today" },
  p1: { me: "Osoba 1", en: "Person 1" },
  p2: { me: "Osoba 2", en: "Person 2" },
});

/** The two columns of the owner's calendar: staff, rooms, courts */
export const DEMO_COLS = localize<Record<string, { a: Text; b: Text }>>({
  nokti: { a: { me: "Lena", en: "Lena" }, b: { me: "Mia", en: "Mia" } },
  berbernice: { a: { me: "Marko", en: "Marko" }, b: { me: "Nemanja", en: "Nemanja" } },
  masaza: { a: { me: "Soba 1", en: "Room 1" }, b: { me: "Soba 2", en: "Room 2" } },
  stomatolozi: { a: { me: "Ordinacija 1", en: "Room 1" }, b: { me: "Ordinacija 2", en: "Room 2" } },
  fitness: { a: { me: "Sala 1", en: "Studio 1" }, b: { me: "Sala 2", en: "Studio 2" } },
  tereni: { a: { me: "Teren 1", en: "Court 1" }, b: { me: "Teren 2", en: "Court 2" } },
  iznajmljivanje: { a: { me: "Bicikli", en: "Bikes" }, b: { me: "Kajaci", en: "Kayaks" } },
});

export function demoColumns(v: Vertical, locale: Locale): [string, string] {
  const c = DEMO_COLS[v.slug];
  return c ? [c.a[locale], c.b[locale]] : ["", ""];
}

export function demoPreview(v: Vertical, locale: Locale): CarouselCard["preview"] {
  return {
    initial: v.mock.initial,
    name: v.mock.name,
    typeLabel: v.mock.typeLabel[locale],
    items: v.mock.items.slice(0, 4).map((it) => ({ name: it.name[locale], meta: it.meta, price: it.price, left: it.left })),
    nextFree: { day: v.mock.pill.day[locale], time: v.mock.pill.time },
    arrive: {
      bio2: SOCIAL.bio2[locale],
      follow: SOCIAL.follow[locale],
      message: SOCIAL.message[locale],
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
  const name = OWN.name[locale];
  return {
    initial: "V",
    name,
    typeLabel: OWN.type[locale],
    items: [
      { name: OWN.service[locale], meta: "30 min", price: "15 €" },
      { name: OWN.longer[locale], meta: "60 min", price: "25 €" },
      { name: OWN.consult[locale], meta: "15 min" },
      { name: OWN.followUp[locale], meta: "20 min" },
    ],
    nextFree: { day: OWN.today[locale], time: "10:00" },
    arrive: {
      bio2: SOCIAL.bio2[locale],
      follow: SOCIAL.follow[locale],
      message: SOCIAL.message[locale],
      caption: "",
      link: `termin.me/${slugify(name)}`,
    },
    cols: [OWN.p1[locale], OWN.p2[locale]],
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
    clientRole: h.clientRole,
    clientSide: h.clientSide,
    ownerRole: h.ownerRole,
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
