// The end of the homepage: how to start, common questions, one last nudge.
// Every answer describes what the app really does today.
import type { Locale } from "@/i18n/dict";
import { extend } from "@/i18n/translate";

type Copy = {
  steps: [string, string];
  faqTitle: string;
  /** privacy: the answer ends with a link to the privacy page */
  faq: { q: string; a: string; privacy?: boolean }[];
  privacyMore: string;
  selfTitle: string;
  selfBody: string;
  forYouTitle: string;
  forYouBody: string;
  stepsNote: string;
};

export const HOME_MORE: Record<Locale, Copy> = extend<Copy>({
  me: {
    steps: ["Upišite usluge i radno vrijeme", "Podijelite svoj link"],
    faqTitle: "Česta pitanja",
    faq: [
      {
        q: "Da li klijenti moraju instalirati aplikaciju?",
        a: "Ne. Otvore vaš link u telefonu, izaberu uslugu i termin i upišu ime i broj telefona. Bez aplikacije i bez naloga.",
      },
      {
        q: "Koliko košta?",
        a: "Prvih 14 dana je besplatno i ne treba vam kartica. Ne uzimamo proviziju od termina. Za cijenu nakon probnog perioda pišite nam na Instagramu ili WhatsAppu.",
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
        a: "Vi, za par minuta: usluge i radno vrijeme su već predloženi za vašu djelatnost. Ako vam je lakše, pišite nam i podesimo sve za vas.",
      },
      {
        q: "Šta se dešava sa podacima klijenata?",
        a: "Čuvamo samo ono što treba za termin: ime, telefon i email ako ga klijent upiše. Vidite ih samo vi.",
        privacy: true,
      },
    ],
    privacyMore: "Više u politici privatnosti",
    selfTitle: "Podesite sami",
    selfBody: "Za par minuta: usluge i radno vrijeme su već predloženi za vašu djelatnost.",
    forYouTitle: "Podesimo mi za vas",
    forYouBody: "Pošaljite nam naziv i usluge. Mi dodamo sve i pošaljemo vam gotov link za zakazivanje.",
    stepsNote: "Nemate vremena? Podesimo sve za vas, a vi samo dobijete link.",
  },
  en: {
    steps: ["Add your services and hours", "Share your link"],
    faqTitle: "Common questions",
    faq: [
      {
        q: "Do clients have to install an app?",
        a: "No. They open your link on their phone, pick a service and a time, and enter their name and phone number. No app, no account.",
      },
      {
        q: "How much does it cost?",
        a: "The first 14 days are free and you don't need a card. We take no commission on bookings. For the price after the trial, message us on Instagram or WhatsApp.",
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
        a: "You, in a few minutes: services and hours are already suggested for your kind of business. If you'd rather not, message us and we'll set it all up for you.",
      },
      {
        q: "What happens to my clients' details?",
        a: "We keep only what a booking needs: name, phone, and email if the client enters one. Only you see them.",
        privacy: true,
      },
    ],
    privacyMore: "More in the privacy policy",
    selfTitle: "Set it up yourself",
    selfBody: "A few minutes: services and hours are already suggested for your business.",
    forYouTitle: "We set it up for you",
    forYouBody: "Send us your business name and services. We add everything and send you a ready booking link.",
    stepsNote: "No time? We set everything up for you, and you just get the link.",
  },
});
