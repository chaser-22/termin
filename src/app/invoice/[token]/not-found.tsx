import { DeadEnd } from "@/components/DeadEnd";
import { DICTS } from "@/i18n/dict";

// A link that doesn't match any invoice. Shown in both languages: an owner may
// open it on any device, in any language setting.
export default function InvoiceNotFound() {
  return (
    <main className="flex-1 grid place-items-center px-4 py-20">
      <DeadEnd message={`${DICTS.me.billing.notFound} ${DICTS.en.billing.notFound}`} home={DICTS.me.common.goHome} />
    </main>
  );
}
