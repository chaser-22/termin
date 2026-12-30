"use client";

import { useState, useTransition } from "react";
import type { BookingStatus } from "@/db/schema";
import { setBookingStatus } from "./actions";

type Labels = { completed: string; noShow: string; cancel: string; restore: string; restoreConflict: string; error: string };

export function BookingActions({ id, status, upcoming, labels }: { id: string; status: BookingStatus; upcoming: boolean; labels: Labels }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [pressed, setPressed] = useState<BookingStatus | null>(null);
  const set = (s: BookingStatus) => {
    // Outside the transition, so the pressed button shows its spinner at once
    setPressed(s);
    start(async () => {
      const res = await setBookingStatus(id, s);
      setError(res?.error === "restoreConflict" ? labels.restoreConflict : res?.error ? labels.error : null);
    });
  };

  return (
    <div className="space-y-2">
      {status !== "confirmed" ? (
        <button className="btn-secondary btn-sm w-full" disabled={pending} onClick={() => set("confirmed")}>
          {pending && pressed === "confirmed" && <span className="spinner" aria-hidden />} {labels.restore}
        </button>
      ) : (
        <div className={`grid gap-2 ${upcoming ? "grid-cols-1" : "grid-cols-3"}`}>
          {/* A booking on a later day can only be cancelled */}
          {!upcoming && (
            <>
              <button className="btn-secondary btn-sm text-ok" disabled={pending} onClick={() => set("completed")}>
                {pending && pressed === "completed" ? <span className="spinner" aria-hidden /> : labels.completed}
              </button>
              <button className="btn-secondary btn-sm" disabled={pending} onClick={() => set("no_show")}>
                {pending && pressed === "no_show" ? <span className="spinner" aria-hidden /> : labels.noShow}
              </button>
            </>
          )}
          <button className="btn-secondary btn-sm text-danger" disabled={pending} onClick={() => set("cancelled")}>
            {pending && pressed === "cancelled" ? <span className="spinner" aria-hidden /> : labels.cancel}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-danger animate-pop-in">{error}</p>}
    </div>
  );
}
