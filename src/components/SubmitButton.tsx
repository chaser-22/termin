"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Check } from "lucide-react";

/**
 * A submit button for server-action forms: shows a spinner while its own
 * submission runs, then a short tick once it's done. A form can have several
 * (Save, Hide), so only the one that was pressed reacts.
 */
export function SubmitButton({ children, className = "", onClick, ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  const [pressed, setPressed] = useState(false);
  const [done, setDone] = useState(false);
  const [wasPending, setWasPending] = useState(pending);

  // When the submission this button started finishes, swap the spinner for a tick
  if (pending !== wasPending) {
    setWasPending(pending);
    if (!pending && pressed) {
      setPressed(false);
      setDone(true);
    }
  }
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 1200);
    return () => clearTimeout(id);
  }, [done]);

  const busy = pending && pressed;
  return (
    <button
      {...props}
      aria-busy={busy || undefined}
      onClick={(e) => {
        setPressed(true);
        onClick?.(e);
      }}
      className={`${className} relative`}
    >
      {/* Keeps its width while the label is swapped for a spinner or a tick */}
      <span className={`inline-flex items-center gap-1.5 transition-opacity duration-150 ${busy || done ? "opacity-0" : ""}`}>{children}</span>
      {(busy || done) && (
        <span className="absolute inset-0 grid place-items-center">
          {busy ? <span className="spinner" aria-hidden /> : <Check className="size-4 animate-pop" strokeWidth={3} aria-hidden />}
        </span>
      )}
    </button>
  );
}
