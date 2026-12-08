// The longer story on each industry page (/za/<slug>): what booking looks like for them
// today, then one working day with Termin, step by step, on real screens, and their own
// questions. The homepage shows one booking; this goes deeper. Only real, built
// features go here. Industries without an entry yet keep the short page.
import type { Locale } from "@/i18n/dict";

type Text = Record<Locale, string>;

/** A booking in the example day: column (staff, room, court), start, length, who, what, how it came in */
export type DayBooking = { col: 0 | 1; start: string; min: number; client: string; service: Text; source: "online" | "phone" | "walkin" };

/** What the screen beside each step of the day shows */
export type DayScreen = "booked" | "calendar" | "walkin" | "break" | "cancel" | "reminder";

export type IndustryPage = {
  /** Today: a real-feeling chat between a client and the owner */
  chat: { from: "client" | "you"; time: string; text: Text }[];
  /** One line under the chat that names the cost of it */
  chatCost: Text;
  /** The same booking with Termin: the owner's notification */
  notice: { client: string; service: Text; time: string; staff: string };
  calm: Text[];
  /** One working day with Termin */
  day: {
    title: Text;
    sub: Text;
    cols: [string, string];
    /** "with <col>" as a client reads it; Montenegrin needs the genitive (kod Marka) */
    withCol: Record<Locale, [string, string]>;
    bookings: DayBooking[];
    /** Index in bookings: the one booked online last night, and the one cancelled in the afternoon */
    online: number;
    cancelled: number;
    walkIn: DayBooking;
    breaks: { col: 0 | 1; start: string; end: string }[];
    /** Tomorrow's booking the reminder is about */
    reminder: { time: string; service: Text; col: 0 | 1 };
    steps: { screen: DayScreen; time: string; title: Text; body: Text }[];
  };
  faq: { q: Text; a: Text }[];
};

/** Section titles and small labels, the same on every industry page */
export const PAGE_TEXT = {
  todayTitle: { me: "Ovako izgleda zakazivanje danas", en: "What booking looks like today" },
  todaySub: { me: "Dok radite, telefon ne prestaje.", en: "While you work, your phone doesn't stop." },
  withTermin: { me: "Isti termin, sa Terminom", en: "The same booking, with Termin" },
  newBooking: { me: "Novi termin", en: "New booking" },
  now: { me: "sada", en: "now" },
  free: { me: "Slobodno", en: "Free" },
  pause: { me: "Pauza", en: "Break" },
  seeDay: { me: "Pogledajte jedan dan", en: "See a day with Termin" },
  tryTitle: { me: "Probajte kao klijent", en: "Try it as a client" },
  trySub: {
    me: "Ovo je prava stranica za zakazivanje, u probnom režimu. Izaberite uslugu i termin, ništa se ne čuva.",
    en: "This is a real booking page in example mode. Pick a service and a time; nothing is saved.",
  },
  faqTitle: { me: "Česta pitanja", en: "Common questions" },
} satisfies Record<string, Text>;

export const INDUSTRY_PAGES: Partial<Record<string, IndustryPage>> = {
  berbernice: {
    chat: [
      { from: "client", time: "14:02", text: { me: "Brate, imaš li nešto danas poslije 5?", en: "Hey, got anything today after 5?" } },
      { from: "you", time: "14:41", text: { me: "U 5 sam pun, može 18:30?", en: "Full at 5. Does 6:30 work?" } },
      { from: "client", time: "14:43", text: { me: "A u 6?", en: "What about 6?" } },
      { from: "you", time: "15:20", text: { me: "U 6 ne može. 18:30 ili sjutra u 10.", en: "6 isn't free. 6:30, or tomorrow at 10." } },
      { from: "client", time: "15:21", text: { me: "Ajde 18:30 👍", en: "Ok, 6:30 👍" } },
    ],
    chatCost: { me: "Pet poruka i više od sat vremena za jedno šišanje.", en: "Five messages and over an hour for one haircut." },
    notice: { client: "Nikola", service: { me: "Šišanje i brada", en: "Haircut and beard" }, time: "18:30", staff: "Marko" },
    calm: [
      { me: "Klijent sam vidi slobodne termine i izabere berberina.", en: "The client sees the free times and picks the barber." },
      { me: "Vi dobijete email, a termin je već u kalendaru.", en: "You get an email, and the booking is already in your calendar." },
      { me: "Niste prekidali šišanje nijednom.", en: "You didn't stop cutting once." },
    ],
    day: {
      title: { me: "Jedan dan u vašoj berbernici", en: "A day in your barbershop" },
      sub: { me: "Šta Termin radi umjesto vas, od noći prije do večeri.", en: "What Termin does for you, from the night before to closing time." },
      cols: ["Marko", "Nemanja"],
      withCol: { me: ["kod Marka", "kod Nemanje"], en: ["with Marko", "with Nemanja"] },
      bookings: [
        { col: 0, start: "09:00", min: 30, client: "Luka", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 0, start: "10:00", min: 45, client: "Stefan", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "phone" },
        { col: 0, start: "16:30", min: 30, client: "Petar", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 0, start: "18:30", min: 45, client: "Nikola", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "online" },
        { col: 1, start: "09:30", min: 30, client: "Filip", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 1, start: "12:00", min: 20, client: "Vuk", service: { me: "Dječije šišanje", en: "Kids' haircut" }, source: "phone" },
        { col: 1, start: "15:00", min: 45, client: "Andrej", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "online" },
      ],
      online: 3,
      cancelled: 2,
      walkIn: { col: 1, start: "11:00", min: 30, client: "", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "walkin" },
      breaks: [
        { col: 0, start: "13:00", end: "14:00" },
        { col: 1, start: "13:30", end: "14:00" },
      ],
      reminder: { time: "10:00", service: { me: "Muško šišanje", en: "Men's haircut" }, col: 0 },
      steps: [
        {
          screen: "booked",
          time: "23:14",
          title: { me: "Nikola zakaže dok vi spavate", en: "Nikola books while you sleep" },
          body: {
            me: "Otvori link iz vašeg Instagram profila, izabere Marka, šišanje i bradu i sjutra u 18:30. Bez ijedne poruke.",
            en: "He opens the link in your Instagram profile and picks Marko, a haircut and beard, tomorrow at 6:30. Not a single message.",
          },
        },
        {
          screen: "calendar",
          time: "08:50",
          title: { me: "Ujutru je dan već složen", en: "In the morning, the day is already planned" },
          body: {
            me: "Svaki berberin ima svoju kolonu. Vidite ko dolazi, na šta i da li je zakazao online ili telefonom.",
            en: "Each barber has their own column. You see who's coming, for what, and whether they booked online or by phone.",
          },
        },
        {
          screen: "walkin",
          time: "11:00",
          title: { me: "Klijent samo navrati", en: "A client walks in" },
          body: {
            me: "Upišete ga za par sekundi kao „Navratio“, i to vrijeme kod Nemanje niko više ne može zakazati online.",
            en: "You add him in seconds as a walk-in, and nobody else can book that time with Nemanja online.",
          },
        },
        {
          screen: "break",
          time: "13:00",
          title: { me: "Pauza za ručak", en: "Lunch break" },
          body: {
            me: "Pauzu podesite jednom u radnom vremenu, a godišnji ili slobodan dan označite kad zatreba. U to vrijeme se termini ne nude.",
            en: "Set the break once in your hours, and mark holidays or a day off when you need to. Those times aren't offered.",
          },
        },
        {
          screen: "cancel",
          time: "15:40",
          title: { me: "Petar otkaže sa svog linka", en: "Petar cancels from his link" },
          body: {
            me: "Vama stiže email, a 16:30 je opet slobodno za nekog drugog. Isto vrijeme kod istog berberina niko ne može zauzeti dvaput.",
            en: "You get an email, and 4:30 is free again for someone else. Nobody can take the same time with the same barber twice.",
          },
        },
        {
          screen: "reminder",
          time: "17:00",
          title: { me: "Sjutrašnji klijenti dobiju podsjetnik", en: "Tomorrow's clients get a reminder" },
          body: {
            me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Manje zaboravljenih termina, bez vašeg kucanja.",
            en: "Clients who left an email get a reminder with a cancel link. Fewer forgotten bookings, without you typing a thing.",
          },
        },
      ],
    },
    faq: [
      {
        q: { me: "Mogu li i dalje zakazivati telefonom?", en: "Can I still take bookings by phone?" },
        a: {
          me: "Možete. Termin koji dogovorite telefonom ili uživo upišete u kalendar, i to vrijeme se odmah zatvara za online zakazivanje.",
          en: "Yes. Add bookings you agree by phone or in person to the calendar, and that time closes for online booking straight away.",
        },
      },
      {
        q: { me: "Mora li klijent da pravi nalog ili skida aplikaciju?", en: "Do clients need an account or an app?" },
        a: {
          me: "Ne. Otvori vaš link, izabere uslugu i termin, upiše ime i broj telefona. Email nije obavezan.",
          en: "No. They open your link, pick a service and a time, and enter their name and phone number. Email is optional.",
        },
      },
      {
        q: { me: "Šta ako klijent ne može da dođe?", en: "What if a client can't make it?" },
        a: {
          me: "Preko svog linka sam otkaže ili pomjeri termin. Vi dobijete email, a vrijeme je opet slobodno za druge.",
          en: "They cancel or move the booking themselves from their link. You get an email, and the time is free again for others.",
        },
      },
      {
        q: { me: "Radim sam, bez drugih berberina. Ima li smisla?", en: "I work alone. Does it still make sense?" },
        a: {
          me: "Ima. Onda imate jedan kalendar i klijent ne bira berberina. Kad nekog zaposlite, dodate ga za par sekundi.",
          en: "Yes. You then have one calendar and clients don't pick a barber. When you hire someone, you add them in seconds.",
        },
      },
    ],
  },
};
