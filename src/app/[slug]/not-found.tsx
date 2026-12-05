import { Suspense } from "react";
import { DeadEnd } from "@/components/DeadEnd";
import { getDict } from "@/i18n/server";

// An address no business uses (or a typo in a shared link)
export default function BusinessNotFound() {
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
  return <DeadEnd message={t.book.notFound} home={t.common.goHome} />;
}
