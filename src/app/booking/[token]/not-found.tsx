import { Suspense } from "react";
import { DeadEnd } from "@/components/DeadEnd";
import { getDict } from "@/i18n/server";

// A booking link that doesn't match any booking
export default function BookingNotFound() {
  return (
    <main className="flex-1 grid place-items-center px-4 py-20">
      <Suspense fallback={null}>
        <Message />
      </Suspense>
    </main>
  );
}

async function Message() {
  const { t } = await getDict();
  return <DeadEnd message={t.booking.notFound} home={t.common.goHome} />;
}
