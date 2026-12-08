// The longer story on each industry page (/za/<slug>): what booking looks like for them
// today, what they get, and their own questions. Only real, built features go here.
// Industries without an entry yet keep the short page.
import type { Locale } from "@/i18n/dict";

type Text = Record<Locale, string>;

export type FeatureIcon = "staff" | "walkin" | "clash" | "timeoff" | "reminder" | "qr";

export type IndustryPage = {
  /** Today: a real-feeling chat between a client and the owner */
  chat: { from: "client" | "you"; time: string; text: Text }[];
  /** One line under the chat that names the cost of it */
  chatCost: Text;
  /** The same booking with Termin: the owner's notification */
  notice: { client: string; service: Text; time: string; staff: string };
  calm: Text[];
  features: { icon: FeatureIcon; title: Text; body: Text }[];
  faq: { q: Text; a: Text }[];
};

/** Section titles and small labels, the same on every industry page */
export const PAGE_TEXT = {
  todayTitle: { me: "Ovako izgleda zakazivanje danas", en: "What booking looks like today" },
  todaySub: { me: "Dok radite, telefon ne prestaje.", en: "While you work, your phone doesn't stop." },
  withTermin: { me: "Isti termin, sa Terminom", en: "The same booking, with Termin" },
  newBooking: { me: "Novi termin", en: "New booking" },
  now: { me: "sada", en: "now" },
  featuresTitle: { me: "Šta dobijate", en: "What you get" },
  tryTitle: { me: "Probajte kao klijent", en: "Try it as a client" },
  trySub: {
    me: "Ovo je prava stranica za zakazivanje, u probnom režimu. Izaberite uslugu i termin, ništa se ne čuva.",
    en: "This is a real booking page in example mode. Pick a service and a time; nothing is saved.",
  },
  faqTitle: { me: "Česta pitanja", en: "Common questions" },
  seeDemo: { me: "Pogledajte kako radi", en: "See how it works" },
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
    features: [
      {
        icon: "staff",
        title: { me: "Svaki berberin, svoj kalendar", en: "Each barber, their own calendar" },
        body: {
          me: "Klijent bira kod koga će, ili „Bilo ko slobodan“. Svako vidi svoj raspored.",
          en: "Clients choose who cuts their hair, or “Anyone available”. Everyone sees their own schedule.",
        },
      },
      {
        icon: "walkin",
        title: { me: "I klijenti koji samo navrate", en: "Walk-ins too" },
        body: {
          me: "Upišete ih u kalendar za par sekundi, pa to vrijeme niko drugi ne može zakazati.",
          en: "Add them to the calendar in seconds, so nobody else can book that time.",
        },
      },
      {
        icon: "clash",
        title: { me: "Nema duplih termina", en: "No double bookings" },
        body: {
          me: "Dvojica ne mogu zakazati isto vrijeme kod istog berberina. Svaki termin se provjeri u trenutku potvrde.",
          en: "Two people can't book the same barber at the same time. Every booking is checked the moment it's confirmed.",
        },
      },
      {
        icon: "timeoff",
        title: { me: "Slobodni dani i pauze", en: "Days off and breaks" },
        body: {
          me: "Označite godišnji, bolovanje ili pauzu za ručak, i ti termini se ne nude.",
          en: "Mark holidays, sick days or a lunch break, and those times aren't offered.",
        },
      },
      {
        icon: "reminder",
        title: { me: "Podsjetnik dan ranije", en: "A reminder the day before" },
        body: {
          me: "Klijent koji ostavi email dobije podsjetnik, a ako otkaže, vama stiže email.",
          en: "Clients who leave an email get a reminder, and if they cancel, you get an email.",
        },
      },
      {
        icon: "qr",
        title: { me: "Link za Instagram i QR kod", en: "Instagram link and QR code" },
        body: {
          me: "Link stavite u bio, a QR kod na ogledalo ili vrata. Klijent zakaže sljedeće šišanje dok plaća.",
          en: "Put the link in your bio and the QR code on the mirror or door. Clients book their next cut while paying.",
        },
      },
    ],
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
