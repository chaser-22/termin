import type { Dict, Locale } from "@/i18n/dict";
import { CONTACT, CONTACT_LINKS } from "@/lib/contact";
import { ContactChooser } from "./ContactChooser";
import { HOME_MORE } from "./homeEnd";

/** The chooser with your contacts filled in. Instagram appears once contact.ts has a username. */
export function MakePageChooser({ locale, t }: { locale: Locale; t: Dict }) {
  const m = HOME_MORE[locale];
  return (
    <ContactChooser
      title={m.chooseTitle}
      hint={m.chooseHint}
      close={t.common.close}
      message={m.message}
      options={[
        { app: "WhatsApp", href: `${CONTACT_LINKS.whatsapp}?text=${encodeURIComponent(m.message)}`, detail: CONTACT.whatsapp },
        { app: "Viber", href: CONTACT_LINKS.viber, detail: CONTACT.viber },
        ...(CONTACT_LINKS.instagram ? [{ app: "Instagram" as const, href: CONTACT_LINKS.instagram, detail: `@${CONTACT.instagram}` }] : []),
      ]}
    />
  );
}
