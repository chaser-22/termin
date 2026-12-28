// The longer story on each industry page (/za/<slug>): what booking looks like for them
// today, then one working day with Termin, step by step, on real screens, and their own
// questions. The homepage shows one booking; this goes deeper. Only real, built
// features go here.
import type { Locale } from "@/i18n/dict";
import { localize } from "@/i18n/translate";

type Text = Record<Locale, string>;

/** A booking in the example day: column (staff, room, court), start, length, who, what, how it came in.
 *  A group class has `places` ("9/12") instead of one client, as in the real calendar. */
export type DayBooking = { col: 0 | 1; start: string; min: number; client: string; service: Text; source: "online" | "phone" | "walkin"; places?: string };

/** What the screen beside each step of the day shows */
export type DayScreen = "booked" | "calendar" | "walkin" | "break" | "cancel" | "reminder";

export type IndustryPage = {
  /** Today: a real-feeling chat between a client and the owner, in the app they use (Viber unless said) */
  chatApp?: "Instagram" | "WhatsApp";
  chat: { from: "client" | "you"; time: string; text: Text }[];
  /** One line under the chat that names the cost of it */
  chatCost: Text;
  /** The same booking with Termin: the owner's notification */
  notice: { client: string; service: Text; time: string; col: 0 | 1 };
  calm: Text[];
  /** One working day with Termin */
  day: {
    title: Text;
    sub: Text;
    cols: Record<Locale, [string, string]>;
    /** First and last hour shown on the calendar */
    hours: [number, number];
    /** What blocked time is called: a lunch break, maintenance… */
    breakLabel: Text;
    /** "with <col>" as a client reads it; Montenegrin needs the genitive (kod Marka) */
    withCol: Record<Locale, [string, string]>;
    bookings: DayBooking[];
    /** The booking made online last night: index in bookings and who made it */
    online: { at: number; who: string };
    /** The afternoon cancellation; for a class, `places` is the count afterwards */
    cancelled: { at: number; who: string; places?: string };
    /** Added by the owner during the day; `replaces` updates that class instead of adding a block */
    walkIn: DayBooking & { replaces?: number };
    breaks: { col: 0 | 1; start: string; end: string }[];
    /** Tomorrow's booking the reminder is about */
    reminder: { time: string; service: Text; col: 0 | 1 };
    steps: { screen: DayScreen; time: string; title: Text; body: Text }[];
  };
  faq: { q: Text; a: Text }[];
};

/** Section titles and small labels, the same on every industry page */
export const PAGE_TEXT = localize<Record<"todayTitle" | "todaySub" | "withTermin" | "newBooking" | "now" | "free" | "seeDay" | "tryTitle" | "trySub" | "faqTitle", Text>>({
  todayTitle: { me: "Ovako izgleda zakazivanje danas", en: "What booking looks like today" },
  todaySub: { me: "Dok radite, telefon ne prestaje.", en: "While you work, your phone doesn't stop." },
  withTermin: { me: "Isti termin, sa Terminom", en: "The same booking, with Termin" },
  newBooking: { me: "Novi termin", en: "New booking" },
  now: { me: "sada", en: "now" },
  free: { me: "Slobodno", en: "Free" },
  seeDay: { me: "Pogledajte jedan dan", en: "See a day with Termin" },
  tryTitle: { me: "Probajte kao klijent", en: "Try it as a client" },
  trySub: {
    me: "Ovo je prava stranica za zakazivanje, u probnom režimu. Izaberite uslugu i termin, ništa se ne čuva.",
    en: "This is a real booking page in example mode. Pick a service and a time; nothing is saved.",
  },
  faqTitle: { me: "Česta pitanja", en: "Common questions" },
});

export const INDUSTRY_PAGES: Record<string, IndustryPage> = localize<Record<string, IndustryPage>>({
  berbernice: {
    chat: [
      { from: "client", time: "14:02", text: { me: "Brate, imaš li nešto danas poslije 5?", en: "Hey, got anything today after 5?" } },
      { from: "you", time: "14:41", text: { me: "U 5 sam pun, može 18:30?", en: "Full at 5. Does 6:30 work?" } },
      { from: "client", time: "14:43", text: { me: "A u 6?", en: "What about 6?" } },
      { from: "you", time: "15:20", text: { me: "U 6 ne može. 18:30 ili sjutra u 10.", en: "6 isn't free. 6:30, or tomorrow at 10." } },
      { from: "client", time: "15:21", text: { me: "Ajde 18:30 👍", en: "Ok, 6:30 👍" } },
    ],
    chatCost: { me: "Pet poruka i više od sat vremena za jedno šišanje.", en: "Five messages and over an hour for one haircut." },
    notice: { client: "Nikola", service: { me: "Šišanje i brada", en: "Haircut and beard" }, time: "18:30", col: 0 },
    calm: [
      { me: "Klijent sam vidi slobodne termine i izabere berberina.", en: "The client sees the free times and picks the barber." },
      { me: "Vi dobijete email, a termin je već u kalendaru.", en: "You get an email, and the booking is already in your calendar." },
      { me: "Niste prekidali šišanje nijednom.", en: "You didn't stop cutting once." },
    ],
    day: {
      title: { me: "Jedan dan u vašoj berbernici", en: "A day in your barbershop" },
      sub: { me: "Šta Termin radi umjesto vas, od noći prije do večeri.", en: "What Termin does for you, from the night before to closing time." },
      cols: { me: ["Marko", "Nemanja"], en: ["Marko", "Nemanja"] },
      hours: [9, 20],
      breakLabel: { me: "Pauza", en: "Break" },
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
      online: { at: 3, who: "Nikola" },
      cancelled: { at: 2, who: "Petar" },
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
  stomatolozi: {
    chat: [
      { from: "client", time: "10:12", text: { me: "Dobar dan, ima li termin ove sedmice za čišćenje?", en: "Hello, any time this week for a cleaning?" } },
      { from: "you", time: "11:30", text: { me: "Dobar dan, može četvrtak u 9:30?", en: "Hello, does Thursday at 9:30 work?" } },
      { from: "client", time: "11:48", text: { me: "Radim tada. Ima li popodne?", en: "I'm at work then. Anything in the afternoon?" } },
      { from: "you", time: "13:05", text: { me: "Petak u 14:00.", en: "Friday at 2pm." } },
      { from: "client", time: "14:20", text: { me: "Može, hvala.", en: "That works, thank you." } },
    ],
    chatCost: { me: "Pet poruka i četiri sata za jedan termin.", en: "Five messages and four hours for one appointment." },
    notice: { client: "Marija", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, time: "09:30", col: 0 },
    calm: [
      { me: "Pacijent sam vidi slobodne termine i izabere onaj koji mu odgovara.", en: "The patient sees the free times and picks one that suits them." },
      { me: "Vi dobijete email, a termin je već u kalendaru.", en: "You get an email, and the booking is already in your calendar." },
      { me: "Niko ne prekida posao da bi odgovorio na poruku.", en: "Nobody stops working to answer a message." },
    ],
    day: {
      title: { me: "Jedan dan u vašoj ordinaciji", en: "A day in your practice" },
      sub: { me: "Šta Termin radi umjesto vas, od večeri prije do kraja smjene.", en: "What Termin does for you, from the evening before to the end of the shift." },
      cols: { me: ["Ordinacija 1", "Ordinacija 2"], en: ["Room 1", "Room 2"] },
      hours: [8, 16],
      breakLabel: { me: "Pauza", en: "Break" },
      withCol: { me: ["Ordinacija 1", "Ordinacija 2"], en: ["Room 1", "Room 2"] },
      bookings: [
        { col: 0, start: "08:30", min: 30, client: "Ana", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
        { col: 0, start: "09:30", min: 45, client: "Marija", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, source: "online" },
        { col: 0, start: "11:00", min: 20, client: "Jovan", service: { me: "Kontrolni pregled", en: "Follow-up check" }, source: "phone" },
        { col: 0, start: "14:00", min: 30, client: "Milica", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
        { col: 1, start: "09:00", min: 30, client: "Petar", service: { me: "Konsultacije", en: "Consultation" }, source: "phone" },
        { col: 1, start: "10:30", min: 45, client: "Ivana", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, source: "online" },
        { col: 1, start: "13:00", min: 30, client: "Luka", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
      ],
      online: { at: 1, who: "Marija" },
      cancelled: { at: 3, who: "Milica" },
      walkIn: { col: 1, start: "11:30", min: 20, client: "Nikola", service: { me: "Kontrolni pregled", en: "Follow-up check" }, source: "phone" },
      breaks: [
        { col: 0, start: "12:00", end: "12:30" },
        { col: 1, start: "12:00", end: "12:30" },
      ],
      reminder: { time: "09:00", service: { me: "Stomatološki pregled", en: "Dental examination" }, col: 0 },
      steps: [
        { screen: "booked", time: "22:40", title: { me: "Pacijentkinja zakaže dok ste kod kuće", en: "A patient books while you're at home" }, body: { me: "Marija otvori vaš link, izabere čišćenje kamenca i sjutra u 9:30. Bez poziva i bez čekanja.", en: "Marija opens your link and picks a scale and polish, tomorrow at 9:30. No call, no waiting." } },
        { screen: "calendar", time: "07:50", title: { me: "Raspored je spreman prije prvog pacijenta", en: "The schedule is ready before the first patient" }, body: { me: "Svaka ordinacija ili doktor ima svoju kolonu. Vidi se ko dolazi, na šta i kako je zakazao.", en: "Each room or doctor has a column. You see who's coming, for what, and how they booked." } },
        { screen: "walkin", time: "10:00", title: { me: "Neko ipak zove telefonom", en: "Someone still phones" }, body: { me: "Upišete ga za par sekundi, i taj termin više niko ne može zakazati online.", en: "Add them in seconds, and nobody can book that time online." } },
        { screen: "break", time: "12:00", title: { me: "Pauza i neradni dani", en: "Breaks and days off" }, body: { me: "Pauzu podesite jednom u radnom vremenu, a godišnji ili kongres označite kad zatreba. Tada se termini ne nude.", en: "Set the break once in your hours, and mark holidays or a conference when needed. Those times aren't offered." } },
        { screen: "cancel", time: "12:40", title: { me: "Pacijentkinja otkaže termin", en: "A patient cancels" }, body: { me: "Vama stiže email, a 14:00 je opet slobodno za nekog drugog.", en: "You get an email, and 2pm is free again for someone else." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnji pacijenti dobiju podsjetnik", en: "Tomorrow's patients get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Da li je ovo i karton pacijenta?", en: "Is this a patient record system too?" }, a: { me: "Ne. Termin vodi samo zakazivanje: ime, kontakt, uslugu i vrijeme. Kartone vodite kao i do sada.", en: "No. Termin only handles bookings: name, contact, service and time. Keep patient records as you do now." } },
      { q: { me: "Mogu li i dalje zakazivati telefonom?", en: "Can we still take bookings by phone?" }, a: { me: "Možete. Upišete termin u kalendar i to vrijeme se odmah zatvara za online zakazivanje.", en: "Yes. Add it to the calendar and that time closes for online booking straight away." } },
      { q: { me: "Šta ako moramo pomjeriti pacijenta?", en: "What if we need to move a patient?" }, a: { me: "Pomjerite termin u kalendaru. Pacijent koji je ostavio email dobije novo vrijeme, a ostale pozovete.", en: "Move the booking in the calendar. Patients who left an email get the new time; call the others." } },
      { q: { me: "Mora li pacijent da pravi nalog?", en: "Do patients need an account?" }, a: { me: "Ne. Izabere uslugu i termin, upiše ime i broj telefona. Email nije obavezan.", en: "No. They pick a service and a time and enter their name and phone. Email is optional." } },
    ],
  },
  nokti: {
    chatApp: "Instagram",
    chat: [
      { from: "client", time: "12:10", text: { me: "Ćao! Imaš li nešto u petak za korekciju? 💅", en: "Hi! Anything on Friday for an infill? 💅" } },
      { from: "you", time: "13:55", text: { me: "Imam u 11, može?", en: "I have 11, does that work?" } },
      { from: "client", time: "14:02", text: { me: "Joj, tad sam na poslu. Poslije 5?", en: "I'm at work then. After 5?" } },
      { from: "you", time: "16:30", text: { me: "17:00 ili 19:00.", en: "5pm or 7pm." } },
      { from: "client", time: "19:15", text: { me: "Ajde 17h 🙏", en: "5pm please 🙏" } },
    ],
    chatCost: { me: "Pet poruka i sedam sati za jedan termin.", en: "Five messages and seven hours for one booking." },
    notice: { client: "Jovana", service: { me: "Korekcija noktiju", en: "Nail infill" }, time: "17:00", col: 0 },
    calm: [
      { me: "Klijentkinja sama vidi slobodne termine i izabere tretman.", en: "The client sees the free times and picks the treatment." },
      { me: "Vama stigne email, a termin je već u kalendaru.", en: "You get an email, and the booking is already in your calendar." },
      { me: "Ne skidate rukavice da biste odgovorili na poruku.", en: "You don't take your gloves off to answer a message." },
    ],
    day: {
      title: { me: "Jedan dan u vašem studiju", en: "A day in your studio" },
      sub: { me: "Šta Termin radi umjesto vas, od noći prije do večeri.", en: "What Termin does for you, from the night before to closing time." },
      cols: { me: ["Lena", "Mia"], en: ["Lena", "Mia"] },
      hours: [9, 19],
      breakLabel: { me: "Pauza", en: "Break" },
      withCol: { me: ["kod Lene", "kod Mie"], en: ["with Lena", "with Mia"] },
      bookings: [
        { col: 0, start: "09:00", min: 60, client: "Sara", service: { me: "Gel lak", en: "Gel polish" }, source: "online" },
        { col: 0, start: "10:30", min: 90, client: "Tijana", service: { me: "Nadogradnja noktiju", en: "Nail extensions" }, source: "online" },
        { col: 0, start: "15:00", min: 45, client: "Maja", service: { me: "Klasični manikir", en: "Classic manicure" }, source: "online" },
        { col: 0, start: "17:00", min: 60, client: "Jovana", service: { me: "Korekcija noktiju", en: "Nail infill" }, source: "online" },
        { col: 1, start: "09:30", min: 45, client: "Nina", service: { me: "Klasični manikir", en: "Classic manicure" }, source: "phone" },
        { col: 1, start: "11:00", min: 60, client: "Teodora", service: { me: "Gel lak", en: "Gel polish" }, source: "online" },
        { col: 1, start: "16:00", min: 90, client: "Anja", service: { me: "Nadogradnja noktiju", en: "Nail extensions" }, source: "online" },
      ],
      online: { at: 3, who: "Jovana" },
      cancelled: { at: 2, who: "Maja" },
      walkIn: { col: 1, start: "12:30", min: 45, client: "Dragana", service: { me: "Klasični manikir", en: "Classic manicure" }, source: "phone" },
      breaks: [
        { col: 0, start: "13:00", end: "13:30" },
        { col: 1, start: "13:30", end: "14:00" },
      ],
      reminder: { time: "09:00", service: { me: "Gel lak", en: "Gel polish" }, col: 0 },
      steps: [
        { screen: "booked", time: "23:40", title: { me: "Klijentkinja zakaže sa vašeg profila", en: "A client books from your profile" }, body: { me: "Jovana vidi vaše radove na Instagramu, otvori link i uzme korekciju kod Lene, sjutra u 17:00.", en: "Jovana sees your work on Instagram, opens the link and books an infill with Lena, tomorrow at 5pm." } },
        { screen: "calendar", time: "08:40", title: { me: "Ujutru znate kako izgleda dan", en: "In the morning you know your day" }, body: { me: "Svaka od vas ima svoju kolonu, sa tretmanom i trajanjem, pa nema preklapanja.", en: "Each of you has a column with treatment and duration, so nothing overlaps." } },
        { screen: "walkin", time: "11:00", title: { me: "Stalna mušterija zove", en: "A regular phones" }, body: { me: "Upišete je za par sekundi, i to vrijeme kod Mie više niko ne može zakazati online.", en: "Add her in seconds, and nobody can book that time with Mia online." } },
        { screen: "break", time: "13:00", title: { me: "Vaša pauza ostaje vaša", en: "Your break stays yours" }, body: { me: "Pauzu podesite jednom u radnom vremenu, a slobodan dan označite kad zatreba.", en: "Set the break once in your hours, and mark a day off when you need it." } },
        { screen: "cancel", time: "14:10", title: { me: "Maja otkaže sa svog linka", en: "Maja cancels from her link" }, body: { me: "Vama stiže email, a 15:00 je opet slobodno za drugu klijentkinju.", en: "You get an email, and 3pm is free again for another client." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnje klijentkinje dobiju podsjetnik", en: "Tomorrow's clients get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Tretmani mi traju različito. Može li to?", en: "My treatments take different times. Does that work?" }, a: { me: "Može. Svaka usluga ima svoje trajanje i cijenu, i nude se samo termini u koje cijela usluga staje.", en: "Yes. Each service has its own duration and price, and only times where the whole treatment fits are offered." } },
      { q: { me: "Radim sama. Ima li smisla?", en: "I work alone. Does it still make sense?" }, a: { me: "Ima. Imate jedan kalendar i klijentkinja ne bira kod koga ide.", en: "Yes. You have one calendar and clients don't have to pick a person." } },
      { q: { me: "Mogu li i dalje primati termine preko poruka?", en: "Can I still book through messages?" }, a: { me: "Možete. Upišete ih u kalendar, i to vrijeme se zatvara za online zakazivanje.", en: "Yes. Add them to the calendar and that time closes for online booking." } },
      { q: { me: "Mora li klijentkinja da skida aplikaciju?", en: "Do clients need to download an app?" }, a: { me: "Ne. Otvori link iz vašeg profila, upiše ime i broj telefona i gotovo.", en: "No. They open the link in your profile, enter name and phone, and that's it." } },
    ],
  },
  masaza: {
    chatApp: "WhatsApp",
    chat: [
      { from: "client", time: "11:20", text: { me: "Hello, do you have a massage today?", en: "Hello, do you have a massage today?" } },
      { from: "you", time: "12:45", text: { me: "Yes, 14:00 or 18:00.", en: "Yes, 2pm or 6pm." } },
      { from: "client", time: "13:10", text: { me: "Is 16:00 possible?", en: "Is 4pm possible?" } },
      { from: "you", time: "14:30", text: { me: "Sorry, 16:00 is taken. 18:00?", en: "Sorry, 4pm is taken. 6pm?" } },
      { from: "client", time: "15:05", text: { me: "Ok, 18:00.", en: "Ok, 6pm." } },
    ],
    chatCost: { me: "Pet poruka i skoro četiri sata, između jedne masaže i druge.", en: "Five messages and nearly four hours, between one massage and the next." },
    notice: { client: "Emma", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, time: "18:00", col: 0 },
    calm: [
      { me: "Gost sam vidi slobodne termine, na svom jeziku.", en: "Guests see the free times, in their own language." },
      { me: "Vi dobijete email, a termin je već u kalendaru.", en: "You get an email, and the booking is already in your calendar." },
      { me: "Ne dopisujete se između tretmana.", en: "No messaging back and forth between treatments." },
    ],
    day: {
      title: { me: "Jedan dan u vašem wellnessu", en: "A day at your spa" },
      sub: { me: "Šta Termin radi umjesto vas, od noći prije do večeri.", en: "What Termin does for you, from the night before to closing time." },
      cols: { me: ["Soba 1", "Soba 2"], en: ["Room 1", "Room 2"] },
      hours: [10, 20],
      breakLabel: { me: "Pauza", en: "Break" },
      withCol: { me: ["Soba 1", "Soba 2"], en: ["Room 1", "Room 2"] },
      bookings: [
        { col: 0, start: "10:00", min: 60, client: "Marta", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "online" },
        { col: 0, start: "11:30", min: 60, client: "Hans", service: { me: "Sportska masaža", en: "Sports massage" }, source: "phone" },
        { col: 0, start: "16:00", min: 30, client: "Elena", service: { me: "Relaks masaža 30 min", en: "Relaxing massage 30 min" }, source: "online" },
        { col: 0, start: "18:00", min: 60, client: "Emma", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "online" },
        { col: 1, start: "10:30", min: 60, client: "Ivan", service: { me: "Sportska masaža", en: "Sports massage" }, source: "online" },
        { col: 1, start: "15:00", min: 60, client: "Olga", service: { me: "Masaža za parove", en: "Couples massage" }, source: "online" },
        { col: 1, start: "17:00", min: 60, client: "Marko", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "phone" },
      ],
      online: { at: 3, who: "Emma" },
      cancelled: { at: 2, who: "Elena" },
      walkIn: { col: 1, start: "12:00", min: 30, client: "Sofia", service: { me: "Relaks masaža 30 min", en: "Relaxing massage 30 min" }, source: "walkin" },
      breaks: [
        { col: 0, start: "13:30", end: "14:30" },
        { col: 1, start: "13:30", end: "14:30" },
      ],
      reminder: { time: "10:30", service: { me: "Sportska masaža", en: "Sports massage" }, col: 1 },
      steps: [
        { screen: "booked", time: "23:05", title: { me: "Gošća zakaže iz hotela", en: "A guest books from the hotel" }, body: { me: "Emma skenira vaš QR kod ili otvori link i uzme relaks masažu sjutra u 18:00, na engleskom.", en: "Emma scans your QR code or opens your link and books a relaxing massage tomorrow at 6pm, in English." } },
        { screen: "calendar", time: "09:30", title: { me: "Sobe su raspoređene", en: "Your rooms are planned" }, body: { me: "Svaka soba ili terapeut ima svoju kolonu, pa se nikad ne zauzmu duplo.", en: "Each room or therapist has a column, so none is ever double booked." } },
        { screen: "walkin", time: "11:45", title: { me: "Gošća uđe sa ulice", en: "Someone walks in" }, body: { me: "Upišete je za par sekundi, i soba je za to vrijeme zauzeta i online.", en: "Add her in seconds, and the room shows as taken online too." } },
        { screen: "break", time: "13:30", title: { me: "Pauza između smjena", en: "A break between shifts" }, body: { me: "Pauzu podesite u radnom vremenu, a slobodne dane označite kad zatreba. Tada se termini ne nude.", en: "Set the break in your hours and mark days off when needed. Those times aren't offered." } },
        { screen: "cancel", time: "14:20", title: { me: "Elena otkaže sa svog linka", en: "Elena cancels from her link" }, body: { me: "Vama stiže email, a 16:00 je opet slobodno za sljedećeg gosta.", en: "You get an email, and 4pm is free for the next guest." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnji gosti dobiju podsjetnik", en: "Tomorrow's guests get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Imamo goste iz inostranstva. Na kom je jeziku stranica?", en: "We have foreign guests. What language is the page in?" }, a: { me: "Na devet jezika, među njima engleski, njemački, italijanski i ruski. Gost bira jezik jednim dodirom.", en: "In nine languages, including English, German, Italian and Russian. Guests switch with one tap." } },
      { q: { me: "Treba mi vrijeme za pripremu sobe između gostiju.", en: "I need time to prepare the room between guests." }, a: { me: "Trajanje usluge podesite tako da uključi i pripremu, pa sljedeći termin počinje poslije toga.", en: "Set the service duration to include preparation, so the next booking starts after it." } },
      { q: { me: "Plaćaju li gosti online?", en: "Do guests pay online?" }, a: { me: "Ne. Termin samo zakazuje; naplaćujete na licu mjesta, kao i do sada.", en: "No. Termin only books; you charge on the spot, as you do now." } },
      { q: { me: "Radimo samo sezonski. Šta zimi?", en: "We're seasonal. What about winter?" }, a: { me: "Označite period kao neradan i u to vrijeme niko ne može zakazati.", en: "Mark the period as closed and nobody can book during it." } },
    ],
  },
  fitness: {
    chat: [
      { from: "client", time: "09:15", text: { me: "Ima li mjesta na jogi večeras?", en: "Any places in yoga tonight?" } },
      { from: "you", time: "10:40", text: { me: "Ima još par, da te upišem?", en: "A couple left, shall I add you?" } },
      { from: "client", time: "12:02", text: { me: "Može, i drugaricu ako stane", en: "Yes, and my friend if there's room" } },
      { from: "you", time: "14:30", text: { me: "Ostalo je samo jedno mjesto 😕", en: "Only one place left 😕" } },
      { from: "client", time: "17:20", text: { me: "Onda ništa, drugi put", en: "Never mind then, another time" } },
    ],
    chatCost: { me: "Osam sati dopisivanja, i na kraju niko ne dođe.", en: "Eight hours of messages, and in the end nobody comes." },
    notice: { client: "Ana", service: { me: "Joga", en: "Yoga" }, time: "18:00", col: 0 },
    calm: [
      { me: "Član vidi raspored i koliko je mjesta ostalo.", en: "Members see the timetable and how many places are left." },
      { me: "Prijavi se sam, a pun čas se zatvara.", en: "They sign up themselves, and a full class closes." },
      { me: "Ne vodite spiskove po Viber grupama.", en: "No more lists kept in Viber groups." },
    ],
    day: {
      title: { me: "Jedan dan u vašem studiju", en: "A day at your studio" },
      sub: { me: "Šta Termin radi umjesto vas, od jutarnjeg do večernjeg časa.", en: "What Termin does for you, from the morning class to the evening one." },
      cols: { me: ["Sala 1", "Sala 2"], en: ["Studio 1", "Studio 2"] },
      hours: [7, 21],
      breakLabel: { me: "Zatvoreno", en: "Closed" },
      withCol: { me: ["Sala 1", "Sala 2"], en: ["Studio 1", "Studio 2"] },
      bookings: [
        { col: 0, start: "07:30", min: 45, client: "", service: { me: "Funkcionalni trening", en: "Functional training" }, source: "online", places: "11/15" },
        { col: 0, start: "10:00", min: 60, client: "", service: { me: "Joga", en: "Yoga" }, source: "online", places: "8/12" },
        { col: 0, start: "18:00", min: 60, client: "", service: { me: "Joga", en: "Yoga" }, source: "online", places: "9/12" },
        { col: 1, start: "09:00", min: 55, client: "", service: { me: "Pilates", en: "Pilates" }, source: "online", places: "6/8" },
        { col: 1, start: "17:00", min: 60, client: "Marko", service: { me: "Personalni trening", en: "Personal training" }, source: "phone" },
        { col: 1, start: "19:00", min: 55, client: "", service: { me: "Pilates", en: "Pilates" }, source: "online", places: "8/8" },
      ],
      online: { at: 2, who: "Ana" },
      cancelled: { at: 5, who: "Jelena", places: "7/8" },
      walkIn: { col: 0, start: "18:00", min: 60, client: "", service: { me: "Joga", en: "Yoga" }, source: "phone", places: "10/12", replaces: 2 },
      breaks: [
        { col: 0, start: "12:00", end: "15:00" },
        { col: 1, start: "12:00", end: "15:00" },
      ],
      reminder: { time: "09:00", service: { me: "Pilates", en: "Pilates" }, col: 1 },
      steps: [
        { screen: "booked", time: "22:15", title: { me: "Ana se prijavi iz kreveta", en: "Ana signs up from bed" }, body: { me: "Otvori raspored, vidi da ima mjesta na jogi i prijavi se za sjutra u 18:00.", en: "She opens the timetable, sees there's room in yoga and signs up for tomorrow at 6pm." } },
        { screen: "calendar", time: "07:00", title: { me: "Znate koliko ljudi dolazi", en: "You know how many are coming" }, body: { me: "Svaki čas pokazuje popunjenost, na primjer 9/12, a klikom vidite spisak prijavljenih.", en: "Each class shows how full it is, such as 9/12, and a click shows who signed up." } },
        { screen: "walkin", time: "11:00", title: { me: "Neko zove da se prijavi", en: "Someone phones to join" }, body: { me: "Dodate ga na čas, i broj slobodnih mjesta se odmah smanji i online.", en: "Add them to the class, and the free places drop online straight away." } },
        { screen: "break", time: "12:00", title: { me: "Kad ne radite", en: "When you're closed" }, body: { me: "Raspored časova podesite jednom, a praznike i odsustva označite kad zatreba.", en: "Set the class timetable once, and mark holidays and absences when needed." } },
        { screen: "cancel", time: "15:30", title: { me: "Mjesto se oslobodi na punom času", en: "A place opens in a full class" }, body: { me: "Jelena otkaže sa svog linka. Vama stiže email, a pilates u 19:00 opet ima jedno mjesto.", en: "Jelena cancels from her link. You get an email, and the 7pm Pilates has a place again." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnji vježbači dobiju podsjetnik", en: "Tomorrow's members get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Šta kad se čas popuni?", en: "What happens when a class is full?" }, a: { me: "Prijave se zatvaraju. Lista čekanja za sada ne postoji.", en: "Sign-ups close. There's no waiting list yet." } },
      { q: { me: "Radite li članarine?", en: "Do you handle memberships?" }, a: { me: "Ne. Termin vodi prijave na časove i termine; članarine naplaćujete kao i do sada.", en: "No. Termin handles class and appointment sign-ups; you charge memberships as you do now." } },
      { q: { me: "Mogu li imati i personalne treninge?", en: "Can I offer personal training too?" }, a: { me: "Možete. Usluga sa jednim mjestom je običan termin, uz časove u rasporedu.", en: "Yes. A service with one place is a normal appointment, alongside your classes." } },
      { q: { me: "Mora li član da pravi nalog?", en: "Do members need an account?" }, a: { me: "Ne. Upiše ime i broj telefona. Email nije obavezan.", en: "No. They enter name and phone number. Email is optional." } },
    ],
  },
  tereni: {
    chat: [
      { from: "client", time: "22:48", text: { me: "E, ima li teren sjutra oko 6?", en: "Hey, a court tomorrow around 6?" } },
      { from: "you", time: "07:55", text: { me: "U 6 ne, može 7?", en: "Not at 6, does 7 work?" } },
      { from: "client", time: "09:30", text: { me: "Čekaj da pitam ekipu", en: "Let me ask the others" } },
      { from: "client", time: "13:10", text: { me: "Može 7", en: "7 works" } },
      { from: "you", time: "13:40", text: { me: "Uh, uzeo neko prije sat vremena", en: "Someone took it an hour ago" } },
    ],
    chatCost: { me: "Skoro petnaest sati, a teren na kraju ode drugome.", en: "Nearly fifteen hours, and the court goes to someone else." },
    notice: { client: "Nikola", service: { me: "Teren 90 min", en: "Court 90 min" }, time: "18:00", col: 0 },
    calm: [
      { me: "Igrač sam vidi slobodne termine i rezerviše odmah.", en: "Players see the free times and book at once." },
      { me: "Vi dobijete email, a teren je već zauzet u kalendaru.", en: "You get an email, and the court is already marked in your calendar." },
      { me: "Nema poziva u jedanaest uveče.", en: "No calls at eleven at night." },
    ],
    day: {
      title: { me: "Jedan dan na vašim terenima", en: "A day at your courts" },
      sub: { me: "Šta Termin radi umjesto vas, od noćne rezervacije do večernjih mečeva.", en: "What Termin does for you, from the late-night booking to the evening matches." },
      cols: { me: ["Teren 1", "Teren 2"], en: ["Court 1", "Court 2"] },
      hours: [13, 23],
      breakLabel: { me: "Održavanje", en: "Maintenance" },
      withCol: { me: ["Teren 1", "Teren 2"], en: ["Court 1", "Court 2"] },
      bookings: [
        { col: 0, start: "13:00", min: 90, client: "Marko", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 0, start: "16:00", min: 60, client: "Stefan", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "phone" },
        { col: 0, start: "18:00", min: 90, client: "Nikola", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 0, start: "20:00", min: 60, client: "Vuk", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "online" },
        { col: 1, start: "14:00", min: 60, client: "Luka", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "online" },
        { col: 1, start: "17:00", min: 90, client: "Petar", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 1, start: "21:00", min: 90, client: "Filip", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
      ],
      online: { at: 2, who: "Nikola" },
      cancelled: { at: 5, who: "Petar" },
      walkIn: { col: 1, start: "15:30", min: 60, client: "Andrej", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "phone" },
      breaks: [
        { col: 1, start: "19:00", end: "20:30" },
      ],
      reminder: { time: "17:00", service: { me: "Teren 90 min", en: "Court 90 min" }, col: 0 },
      steps: [
        { screen: "booked", time: "23:10", title: { me: "Rezervacija stiže u 23h, bez poziva", en: "A booking at 11pm, without a call" }, body: { me: "Nikola izabere 90 minuta, sjutra u 18:00 na Terenu 1. Vi spavate.", en: "Nikola picks 90 minutes, tomorrow at 6pm on court 1. You're asleep." } },
        { screen: "calendar", time: "09:00", title: { me: "Svi tereni na jednom ekranu", en: "All courts on one screen" }, body: { me: "Svaki teren je jedna kolona. Odmah se vidi šta je slobodno.", en: "Each court is a column. You see what's free at a glance." } },
        { screen: "walkin", time: "12:30", title: { me: "Neko zove za popodne", en: "Someone phones for the afternoon" }, body: { me: "Upišete ga za par sekundi, i taj teren u to vrijeme više niko ne može rezervisati.", en: "Add them in seconds, and nobody else can book that court then." } },
        { screen: "break", time: "14:00", title: { me: "Teren ide na održavanje", en: "A court needs maintenance" }, body: { me: "Označite sate za jedan teren, i u to vrijeme se ne nudi. Drugi teren radi normalno.", en: "Block the hours for one court and they aren't offered. The other court runs as usual." } },
        { screen: "cancel", time: "15:45", title: { me: "Ekipa otkaže", en: "A team cancels" }, body: { me: "Vama stiže email, a Teren 2 u 17:00 je opet slobodan za drugu ekipu.", en: "You get an email, and court 2 at 5pm is free for another team." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnji igrači dobiju podsjetnik", en: "Tomorrow's players get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Plaćaju li igrači unaprijed?", en: "Do players pay in advance?" }, a: { me: "Ne. Termin za sada ne naplaćuje online; plaćaju na terenu, kao i do sada.", en: "No. Termin doesn't take online payments yet; they pay at the court, as now." } },
      { q: { me: "Mogu li različite dužine termina?", en: "Can I offer different lengths?" }, a: { me: "Možete, na primjer 60, 90 i 120 minuta, svaka sa svojom cijenom.", en: "Yes, for example 60, 90 and 120 minutes, each with its own price." } },
      { q: { me: "Mora li igrač da bira teren?", en: "Do players have to pick a court?" }, a: { me: "Ne mora. Može izabrati teren ili bilo koji slobodan.", en: "No. They can choose a court or take any free one." } },
      { q: { me: "Imamo stalne ekipe koje zovu telefonom.", en: "Our regular teams phone us." }, a: { me: "Upišete ih u kalendar, i taj termin se odmah zatvara za druge.", en: "Add them to the calendar and that time closes for everyone else." } },
    ],
  },
  iznajmljivanje: {
    chatApp: "WhatsApp",
    chat: [
      { from: "client", time: "08:10", text: { me: "Hi! Can we rent a kayak today?", en: "Hi! Can we rent a kayak today?" } },
      { from: "you", time: "10:35", text: { me: "Sorry, was on the water. What time?", en: "Sorry, was on the water. What time?" } },
      { from: "client", time: "10:50", text: { me: "Around 13:00, half day", en: "Around 1pm, half day" } },
      { from: "you", time: "12:20", text: { me: "Ok, one is free.", en: "Ok, one is free." } },
      { from: "client", time: "12:45", text: { me: "We already booked elsewhere, sorry", en: "We already booked elsewhere, sorry" } },
    ],
    chatCost: { me: "Odgovorili ste kad ste stigli, a turisti su već otišli drugdje.", en: "You answered when you could, and the tourists had gone elsewhere." },
    notice: { client: "Lukas", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, time: "10:00", col: 1 },
    calm: [
      { me: "Turista sam vidi šta je slobodno i rezerviše, na engleskom.", en: "Tourists see what's free and book it, in English." },
      { me: "Vi dobijete email, a oprema je zauzeta u kalendaru.", en: "You get an email, and the equipment is marked in your calendar." },
      { me: "Ne odgovarate na poruke dok ste na vodi.", en: "No answering messages while you're out on the water." },
    ],
    day: {
      title: { me: "Jedan dan u vašem rentalu", en: "A day at your rental" },
      sub: { me: "Šta Termin radi umjesto vas, od noći prije do povratka opreme.", en: "What Termin does for you, from the night before to the last return." },
      cols: { me: ["Kajak 1", "Bicikl 1"], en: ["Kayak 1", "Bike 1"] },
      hours: [9, 19],
      breakLabel: { me: "Servis", en: "Service" },
      withCol: { me: ["Kajak 1", "Bicikl 1"], en: ["Kayak 1", "Bike 1"] },
      bookings: [
        { col: 0, start: "09:00", min: 60, client: "Tom", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 0, start: "10:30", min: 60, client: "Anna", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "phone" },
        { col: 0, start: "13:00", min: 240, client: "Marc", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, source: "online" },
        { col: 0, start: "17:30", min: 60, client: "Sofia", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 1, start: "10:00", min: 240, client: "Lukas", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, source: "online" },
        { col: 1, start: "15:00", min: 60, client: "Julia", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 1, start: "17:00", min: 60, client: "Ben", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
      ],
      online: { at: 4, who: "Lukas" },
      cancelled: { at: 5, who: "Julia" },
      walkIn: { col: 0, start: "11:45", min: 60, client: "Pierre", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "walkin" },
      breaks: [
        { col: 1, start: "14:00", end: "15:00" },
      ],
      reminder: { time: "09:00", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, col: 0 },
      steps: [
        { screen: "booked", time: "23:20", title: { me: "Turista rezerviše iz apartmana", en: "A tourist books from the apartment" }, body: { me: "Lukas skenira vaš QR kod i uzme bicikl na pola dana, sjutra od 10:00.", en: "Lukas scans your QR code and takes a bike for half a day, tomorrow from 10am." } },
        { screen: "calendar", time: "08:45", title: { me: "Vidite šta kad izlazi i kad se vraća", en: "You see what goes out and when it's back" }, body: { me: "Svaki komad opreme je jedna kolona, sa trajanjem svake rezervacije.", en: "Each piece of equipment is a column, with the length of every booking." } },
        { screen: "walkin", time: "11:40", title: { me: "Neko dođe sa plaže", en: "Someone walks up from the beach" }, body: { me: "Upišete ga za par sekundi, i kajak se za to vrijeme ne nudi online.", en: "Add them in seconds, and the kayak isn't offered online for that time." } },
        { screen: "break", time: "14:00", title: { me: "Bicikl ide na servis", en: "A bike goes in for service" }, body: { me: "Označite sate za taj komad opreme, i u to vrijeme se ne može rezervisati.", en: "Block the hours for that item and it can't be booked then." } },
        { screen: "cancel", time: "14:30", title: { me: "Julia otkaže", en: "Julia cancels" }, body: { me: "Vama stiže email, a bicikl u 15:00 je opet slobodan.", en: "You get an email, and the bike at 3pm is free again." } },
        { screen: "reminder", time: "17:00", title: { me: "Sjutrašnji gosti dobiju podsjetnik", en: "Tomorrow's customers get a reminder" }, body: { me: "Ko je ostavio email, dobije podsjetnik sa linkom za otkazivanje. Bez vašeg kucanja.", en: "Those who left an email get a reminder with a cancel link, without you typing a thing." } },
      ],
    },
    faq: [
      { q: { me: "Mogu li rezervisati na više dana?", en: "Can they book for several days?" }, a: { me: "Za sada ne. Rezervacije su po satima, do jednog dana (najviše 10 sati).", en: "Not yet. Bookings are by the hour, up to one day (10 hours at most)." } },
      { q: { me: "Uzimate li depozit ili plaćanje online?", en: "Do you take a deposit or online payment?" }, a: { me: "Ne. Termin samo rezerviše; naplatu i depozit uzimate pri preuzimanju.", en: "No. Termin only books; take payment and any deposit at pickup." } },
      { q: { me: "Šta ako je loše vrijeme?", en: "What about bad weather?" }, a: { me: "Rezervaciju pomjerite ili otkažete u kalendaru. Kod pomjeranja gost sa emailom dobije novo vrijeme; za otkazivanje mu javite.", en: "Move or cancel the booking in the calendar. If you move it, guests with an email get the new time; if you cancel, let them know." } },
      { q: { me: "Radimo samo ljeti.", en: "We only work in summer." }, a: { me: "Van sezone označite period kao neradan i niko ne može rezervisati.", en: "Off season, mark the period as closed and nobody can book." } },
    ],
  },
});
