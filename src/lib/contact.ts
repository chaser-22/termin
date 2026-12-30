// How business owners reach you.
export const CONTACT = {
  /** Your Instagram username, without @. Leave empty until the account exists: the links stay hidden */
  instagram: "",
  viber: "+382 69 574 369",
  whatsapp: "+46 76 434 7009",
  /** Change before going live */
  email: "info@termin.me",
};

const digits = (phone: string) => phone.replace(/\D/g, "");
export const CONTACT_LINKS = {
  instagram: CONTACT.instagram ? `https://instagram.com/${CONTACT.instagram}` : null,
  call: `tel:+${digits(CONTACT.viber)}`,
  viber: `viber://chat?number=%2B${digits(CONTACT.viber)}`,
  whatsapp: `https://wa.me/${digits(CONTACT.whatsapp)}`,
};

/** Monthly price shown on the "Continue" card, e.g. "15 €". Leave null until you decide. */
export const PRICE_PER_MONTH: string | null = null;
