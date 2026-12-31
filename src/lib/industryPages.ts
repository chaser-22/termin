// The words on each industry page (/za/<slug>) below the shared ones: their headline,
// the example calendar, and their own questions. Only real, built features go here.
import type { Locale } from "@/i18n/dict";
import { localize } from "@/i18n/translate";

type Text = Record<Locale, string>;

/** A booking in the example calendar: column (staff, room, court), start, length, who, what, how it came in.
 *  A group class has `places` ("9/12") instead of one client, as in the real calendar. */
export type DayBooking = { col: 0 | 1; start: string; min: number; client: string; service: Text; source: "online" | "phone" | "walkin"; places?: string };

export type IndustryPage = {
  /** The headline, the label over the phone, and who the reminder is for */
  hero: { title: Text; seen: Text; forThem: Text };
  /** The booking the owner's email is about */
  notice: { client: string; service: Text; time: string; col: 0 | 1 };
  /** The example calendar */
  day: { cols: Record<Locale, [string, string]>; bookings: DayBooking[] };
  faq: { q: Text; a: Text }[];
};

/** The words that are the same on every industry page */
export const PAGE_TEXT = localize<Record<"sub" | "example" | "getTitle" | "forYou" | "faqTitle" | "yourView" | "calendar" | "tryHint" | "tryDone" | "you" | "again" | "pocketTitle" | "scanTitle" | "openExample" | "pocketBody", Text>>({
  sub: { me: "Napravimo vam stranicu za zakazivanje. Vi samo pošaljete cjenovnik.", en: "We build you a booking page. You just send your price list." },
  example: { me: "Primjer stranice", en: "Example page" },
  getTitle: { me: "Šta dobijate", en: "What you get" },
  forYou: { me: "Za vas", en: "For you" },
  faqTitle: { me: "Česta pitanja", en: "Common questions" },
  yourView: { me: "Ovo vidite vi", en: "What you see" },
  calendar: { me: "Vaš kalendar", en: "Your calendar" },
  tryHint: { me: "Probajte: izaberite termin na telefonu.", en: "Try it: pick a time on the phone." },
  tryDone: { me: "Eto ga u vašem kalendaru.", en: "There it is in your calendar." },
  you: { me: "Vi", en: "You" },
  again: { me: "Probajte ponovo", en: "Try again" },
  pocketTitle: { me: "Email stiže na vaš telefon", en: "Emails arrive on your phone" },
  scanTitle: { me: "Probajte na svom telefonu", en: "Try it on your phone" },
  openExample: { me: "Otvorite primjer", en: "Open the example" },
  pocketBody: { me: "Svaki novi i svaki otkazani termin, čim se desi.", en: "Every new and every cancelled booking, as it happens." },
});

export const INDUSTRY_PAGES: Record<string, IndustryPage> = localize<Record<string, IndustryPage>>({
  berbernice: {
    hero: {
      title: { me: "Vaši klijenti zakazuju sami.", en: "Your customers book themselves." },
      seen: { me: "Ovo vide klijenti", en: "What customers see" },
      forThem: { me: "Za klijente", en: "For customers" },
    },
    notice: { client: "Nikola", service: { me: "Šišanje i brada", en: "Haircut and beard" }, time: "18:30", col: 0 },
    day: {
      cols: { me: ["Marko", "Nemanja"], en: ["Marko", "Nemanja"] },
      bookings: [
        { col: 0, start: "09:00", min: 30, client: "Luka", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 0, start: "10:00", min: 45, client: "Stefan", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "phone" },
        { col: 0, start: "16:30", min: 30, client: "Petar", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 0, start: "18:30", min: 45, client: "Nikola", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "online" },
        { col: 1, start: "09:30", min: 30, client: "Filip", service: { me: "Muško šišanje", en: "Men's haircut" }, source: "online" },
        { col: 1, start: "12:00", min: 20, client: "Vuk", service: { me: "Dječije šišanje", en: "Kids' haircut" }, source: "phone" },
        { col: 1, start: "15:00", min: 45, client: "Andrej", service: { me: "Šišanje i brada", en: "Haircut and beard" }, source: "online" },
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
          me: "Ima. Onda imate jedan kalendar i klijent ne bira berberina. Kad nekog zaposlite, javite nam i dodaćemo ga.",
          en: "Yes. You then have one calendar and clients don't pick a barber. When you hire someone, tell us and we'll add them.",
        },
      },
    ],
  },
  stomatolozi: {
    hero: {
      title: { me: "Vaši pacijenti zakazuju sami.", en: "Your patients book themselves." },
      seen: { me: "Ovo vide pacijenti", en: "What patients see" },
      forThem: { me: "Za pacijente", en: "For patients" },
    },
    notice: { client: "Marija", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, time: "09:30", col: 0 },
    day: {
      cols: { me: ["Ordinacija 1", "Ordinacija 2"], en: ["Room 1", "Room 2"] },
      bookings: [
        { col: 0, start: "08:30", min: 30, client: "Ana", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
        { col: 0, start: "09:30", min: 45, client: "Marija", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, source: "online" },
        { col: 0, start: "11:00", min: 20, client: "Jovan", service: { me: "Kontrolni pregled", en: "Follow-up check" }, source: "phone" },
        { col: 0, start: "14:00", min: 30, client: "Milica", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
        { col: 1, start: "09:00", min: 30, client: "Petar", service: { me: "Konsultacije", en: "Consultation" }, source: "phone" },
        { col: 1, start: "10:30", min: 45, client: "Ivana", service: { me: "Čišćenje kamenca", en: "Scale and polish" }, source: "online" },
        { col: 1, start: "13:00", min: 30, client: "Luka", service: { me: "Stomatološki pregled", en: "Dental examination" }, source: "online" },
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
    hero: {
      title: { me: "Vaše klijentkinje zakazuju same.", en: "Your clients book themselves." },
      seen: { me: "Ovo vide klijentkinje", en: "What your clients see" },
      forThem: { me: "Za klijentkinje", en: "For your clients" },
    },
    notice: { client: "Jovana", service: { me: "Korekcija noktiju", en: "Nail infill" }, time: "17:00", col: 0 },
    day: {
      cols: { me: ["Lena", "Mia"], en: ["Lena", "Mia"] },
      bookings: [
        { col: 0, start: "09:00", min: 60, client: "Sara", service: { me: "Gel lak", en: "Gel polish" }, source: "online" },
        { col: 0, start: "10:30", min: 90, client: "Tijana", service: { me: "Nadogradnja noktiju", en: "Nail extensions" }, source: "online" },
        { col: 0, start: "15:00", min: 45, client: "Maja", service: { me: "Klasični manikir", en: "Classic manicure" }, source: "online" },
        { col: 0, start: "17:00", min: 60, client: "Jovana", service: { me: "Korekcija noktiju", en: "Nail infill" }, source: "online" },
        { col: 1, start: "09:30", min: 45, client: "Nina", service: { me: "Klasični manikir", en: "Classic manicure" }, source: "phone" },
        { col: 1, start: "11:00", min: 60, client: "Teodora", service: { me: "Gel lak", en: "Gel polish" }, source: "online" },
        { col: 1, start: "16:00", min: 90, client: "Anja", service: { me: "Nadogradnja noktiju", en: "Nail extensions" }, source: "online" },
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
    hero: {
      title: { me: "Vaši gosti zakazuju sami.", en: "Your guests book themselves." },
      seen: { me: "Ovo vide gosti", en: "What guests see" },
      forThem: { me: "Za goste", en: "For guests" },
    },
    notice: { client: "Emma", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, time: "18:00", col: 0 },
    day: {
      cols: { me: ["Soba 1", "Soba 2"], en: ["Room 1", "Room 2"] },
      bookings: [
        { col: 0, start: "10:00", min: 60, client: "Marta", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "online" },
        { col: 0, start: "11:30", min: 60, client: "Hans", service: { me: "Sportska masaža", en: "Sports massage" }, source: "phone" },
        { col: 0, start: "16:00", min: 30, client: "Elena", service: { me: "Relaks masaža 30 min", en: "Relaxing massage 30 min" }, source: "online" },
        { col: 0, start: "18:00", min: 60, client: "Emma", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "online" },
        { col: 1, start: "10:30", min: 60, client: "Ivan", service: { me: "Sportska masaža", en: "Sports massage" }, source: "online" },
        { col: 1, start: "15:00", min: 60, client: "Olga", service: { me: "Masaža za parove", en: "Couples massage" }, source: "online" },
        { col: 1, start: "17:00", min: 60, client: "Marko", service: { me: "Relaks masaža 60 min", en: "Relaxing massage 60 min" }, source: "phone" },
      ],
    },
    faq: [
      { q: { me: "Imamo goste iz inostranstva. Na kom je jeziku stranica?", en: "We have foreign guests. What language is the page in?" }, a: { me: "Na devet jezika, među njima engleski, njemački, italijanski i ruski. Gost bira jezik jednim dodirom.", en: "In nine languages, including English, German, Italian and Russian. Guests switch with one tap." } },
      { q: { me: "Treba mi vrijeme za pripremu sobe između gostiju.", en: "I need time to prepare the room between guests." }, a: { me: "Javite nam i u trajanje usluge uračunaćemo pripremu, pa sljedeći termin počinje poslije toga.", en: "Tell us and we'll include preparation in the service's duration, so the next booking starts after it." } },
      { q: { me: "Plaćaju li gosti online?", en: "Do guests pay online?" }, a: { me: "Ne. Termin samo zakazuje; naplaćujete na licu mjesta, kao i do sada.", en: "No. Termin only books; you charge on the spot, as you do now." } },
      { q: { me: "Radimo samo sezonski. Šta zimi?", en: "We're seasonal. What about winter?" }, a: { me: "Označite period kao neradan i u to vrijeme niko ne može zakazati.", en: "Mark the period as closed and nobody can book during it." } },
    ],
  },
  fitness: {
    hero: {
      title: { me: "Članovi se prijavljuju sami.", en: "Your members sign up themselves." },
      seen: { me: "Ovo vide članovi", en: "What members see" },
      forThem: { me: "Za članove", en: "For members" },
    },
    notice: { client: "Ana", service: { me: "Joga", en: "Yoga" }, time: "18:00", col: 0 },
    day: {
      cols: { me: ["Sala 1", "Sala 2"], en: ["Studio 1", "Studio 2"] },
      bookings: [
        { col: 0, start: "07:30", min: 45, client: "", service: { me: "Funkcionalni trening", en: "Functional training" }, source: "online", places: "11/15" },
        { col: 0, start: "10:00", min: 60, client: "", service: { me: "Joga", en: "Yoga" }, source: "online", places: "8/12" },
        { col: 0, start: "18:00", min: 60, client: "", service: { me: "Joga", en: "Yoga" }, source: "online", places: "9/12" },
        { col: 1, start: "09:00", min: 55, client: "", service: { me: "Pilates", en: "Pilates" }, source: "online", places: "6/8" },
        { col: 1, start: "17:00", min: 60, client: "Marko", service: { me: "Personalni trening", en: "Personal training" }, source: "phone" },
        { col: 1, start: "19:00", min: 55, client: "", service: { me: "Pilates", en: "Pilates" }, source: "online", places: "8/8" },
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
    hero: {
      title: { me: "Igrači sami rezervišu teren.", en: "Players book the court themselves." },
      seen: { me: "Ovo vide igrači", en: "What players see" },
      forThem: { me: "Za igrače", en: "For players" },
    },
    notice: { client: "Nikola", service: { me: "Teren 90 min", en: "Court 90 min" }, time: "18:00", col: 0 },
    day: {
      cols: { me: ["Teren 1", "Teren 2"], en: ["Court 1", "Court 2"] },
      bookings: [
        { col: 0, start: "13:00", min: 90, client: "Marko", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 0, start: "16:00", min: 60, client: "Stefan", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "phone" },
        { col: 0, start: "18:00", min: 90, client: "Nikola", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 0, start: "20:00", min: 60, client: "Vuk", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "online" },
        { col: 1, start: "14:00", min: 60, client: "Luka", service: { me: "Teren 60 min", en: "Court 60 min" }, source: "online" },
        { col: 1, start: "17:00", min: 90, client: "Petar", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
        { col: 1, start: "21:00", min: 90, client: "Filip", service: { me: "Teren 90 min", en: "Court 90 min" }, source: "online" },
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
    hero: {
      title: { me: "Turisti rezervišu sami.", en: "Tourists book themselves." },
      seen: { me: "Ovo vide turisti", en: "What tourists see" },
      forThem: { me: "Za turiste", en: "For tourists" },
    },
    notice: { client: "Lukas", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, time: "10:00", col: 1 },
    day: {
      cols: { me: ["Kajak 1", "Bicikl 1"], en: ["Kayak 1", "Bike 1"] },
      bookings: [
        { col: 0, start: "09:00", min: 60, client: "Tom", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 0, start: "10:30", min: 60, client: "Anna", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "phone" },
        { col: 0, start: "13:00", min: 240, client: "Marc", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, source: "online" },
        { col: 0, start: "17:30", min: 60, client: "Sofia", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 1, start: "10:00", min: 240, client: "Lukas", service: { me: "Pola dana (4 sata)", en: "Half day (4 hours)" }, source: "online" },
        { col: 1, start: "15:00", min: 60, client: "Julia", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
        { col: 1, start: "17:00", min: 60, client: "Ben", service: { me: "Iznajmljivanje 1 sat", en: "Rental 1 hour" }, source: "online" },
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
