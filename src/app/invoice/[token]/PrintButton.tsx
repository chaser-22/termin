"use client";

import { Printer } from "lucide-react";

/** Opens the browser's print dialog, where "Save as PDF" makes the PDF. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn-secondary btn-sm">
      <Printer className="size-4" /> {label}
    </button>
  );
}
