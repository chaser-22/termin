// The end of the homepage: how to start, common questions, one last nudge.
// Every answer describes what the app really does today.
import type { Locale } from "@/i18n/dict";
import { extend } from "@/i18n/translate";

type Copy = {
  /** the one main button, and the message it opens WhatsApp with */
  cta: string;
  message: string;
  chooseTitle: string;
  chooseHint: string;
  trust: string[];
  steps: { title: string; body: string }[];
  faqTitle: string;
  /** privacy: the answer ends with a link to the privacy page */
  faq: { q: string; a: string; privacy?: boolean }[];
  privacyMore: string;
  priceTitle: string;
  pricePlan: string;
  pricePeriod: string;
  priceItems: string[];
  /** {solo} is the one-person yearly price */
  priceSolo: string;
  endTitle: string;
  endBody: string;
};

export const HOME_MORE: Record<Locale, Copy> = extend<Copy>({
  me: {
    cta: "Napravite mi stranicu",
    chooseTitle: "Gdje želite da nam pišete?",
    chooseHint: "Na Viberu samo zalijepite poruku koju smo vam kopirali.",
    message: "Zdravo! Želim stranicu za zakazivanje za svoj posao.",
    trust: ["30 dana besplatno", "Bez kartice", "Bez provizije"],
    steps: [
      { title: "Pošaljete nam cjenovnik", body: "Uz radno vrijeme. Dovoljna je i slika ekrana." },
      { title: "Napravimo vam stranicu", body: "Sa vašim uslugama, cijenama i radnim vremenom." },
      { title: "Podijelite svoj link", body: "Stavite ga u Instagram biografiju. Klijenti sami zakazuju." },
    ],
    faqTitle: "Česta pitanja",
    faq: [
      {
        q: "Da li klijenti moraju instalirati aplikaciju?",
        a: "Ne. Otvore vaš link u telefonu, izaberu uslugu i termin i upišu ime i broj telefona. Bez aplikacije i bez naloga.",
      },
      {
        q: "Koliko košta?",
        a: "Prvih 30 dana je besplatno kada vam mi napravimo stranicu i ne treba vam kartica. Poslije toga je {studio} godišnje za studio od 2 do 6 osoba, ili {solo} godišnje ako radite sami, uplatom na račun. Ne uzimamo proviziju od termina.",
      },
      {
        q: "Mogu li i dalje zakazivati telefonom?",
        a: "Naravno. Termine dogovorene telefonom upišete u isti kalendar, pa niko ne može online zakazati u isto vrijeme.",
      },
      {
        q: "Šta ako klijent zaboravi ili ne može doći?",
        a: "Dan ranije dobije podsjetnik emailom. Ako ne može doći, otkaže preko svog linka i termin se odmah oslobodi za nekog drugog.",
      },
      {
        q: "Ko sve podešava?",
        a: "Mi. Pošaljete cjenovnik i radno vrijeme, a mi vam pošaljemo gotovu stranicu.",
      },
      {
        q: "Šta se dešava sa podacima klijenata?",
        a: "Čuvamo samo ono što treba za termin: ime, telefon i email ako ga klijent upiše. Vidite ih samo vi.",
        privacy: true,
      },
    ],
    privacyMore: "Više u politici privatnosti",
    priceTitle: "Cijena",
    pricePlan: "Studio, 2–6 osoba",
    pricePeriod: "godišnje",
    priceItems: ["Stranicu vam podesimo besplatno uz godišnje plaćanje", "Vaš link, bez drugih salona pored vas", "Bez provizije od termina", "Plaćate na račun, po predračunu"],
    priceSolo: "Radite sami? Solo je {solo} godišnje.",
    endTitle: "Napravimo vam stranicu za zakazivanje",
    endBody: "Pošaljite nam cjenovnik, a ostalo je naše.",
  },
  en: {
    cta: "Make my page",
    chooseTitle: "Where do you want to message us?",
    chooseHint: "On Viber, just paste the message we copied for you.",
    message: "Hi! I'd like a booking page for my business.",
    trust: ["30 days free", "No card", "No commission"],
    steps: [
      { title: "Send us your price list", body: "With your opening hours. A screenshot is enough." },
      { title: "We build your page", body: "With your services, prices and opening hours." },
      { title: "Share your link", body: "Put it in your Instagram bio. Clients book on their own." },
    ],
    faqTitle: "Common questions",
    faq: [
      {
        q: "Do clients have to install an app?",
        a: "No. They open your link on their phone, pick a service and a time, and enter their name and phone number. No app, no account.",
      },
      {
        q: "How much does it cost?",
        a: "The first 30 days are free when we build your page, and you don't need a card. After that it's {studio} a year for a studio of 2 to 6 people, or {solo} a year if you work alone, paid by bank transfer. We take no commission on bookings.",
      },
      {
        q: "Can I still take bookings by phone?",
        a: "Of course. Add phone bookings to the same calendar, so nobody can book that time online.",
      },
      {
        q: "What if a client forgets or can't come?",
        a: "They get a reminder by email the day before. If they can't come, they cancel from their link and the slot frees up for someone else right away.",
      },
      {
        q: "Who sets everything up?",
        a: "We do. You send your price list and opening hours, and we send you a ready page.",
      },
      {
        q: "What happens to my clients' details?",
        a: "We keep only what a booking needs: name, phone, and email if the client enters one. Only you see them.",
        privacy: true,
      },
    ],
    privacyMore: "More in the privacy policy",
    priceTitle: "Price",
    pricePlan: "Studio, 2–6 staff",
    pricePeriod: "a year",
    priceItems: ["We set up your page, free with yearly payment", "Your own link, with no other businesses next to it", "No commission on bookings", "Paid by bank transfer, against an invoice"],
    priceSolo: "Working alone? Solo is {solo} a year.",
    endTitle: "Let us build your booking page",
    endBody: "Send us your price list and we'll take care of the rest.",
  },
});
