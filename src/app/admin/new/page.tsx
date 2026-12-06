import { requireAdmin } from "@/lib/server/admin";
import { DemoForm } from "./DemoForm";

export const metadata = { title: "New demo page" };

export default async function NewDemoPage() {
  await requireAdmin();
  return (
    <div className="max-w-4xl space-y-5 stagger">
      <div>
        <h1 className="display text-[40px]">New demo page</h1>
        <p className="mt-1 text-sm text-muted">
          Paste the studio&apos;s price list from Instagram. You get their own booking page to put in your first message. It isn&apos;t public or bookable until they
          claim it through the link.
        </p>
      </div>
      <DemoForm />
    </div>
  );
}
