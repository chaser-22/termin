"use client";

// Not everyone has WhatsApp, so "Make my page" asks which app to use. Mounted
// once per page; any link to #make-page on that page opens it.
import { useEffect, useRef } from "react";
import { Camera, MessageCircle, Phone, X } from "lucide-react";

export const MAKE_PAGE_HREF = "#make-page";

type Props = {
  title: string;
  /** Viber and Instagram can't open with a message written, so it is copied instead */
  hint: string;
  close: string;
  message: string;
  options: { app: "WhatsApp" | "Viber" | "Instagram"; href: string; detail: string }[];
};

const ICONS = { WhatsApp: MessageCircle, Viber: Phone, Instagram: Camera };

export function ContactChooser({ title, hint, close, message, options }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const open = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(`a[href$="${MAKE_PAGE_HREF}"]`)) return;
      // before Next's Link handles it, so the address doesn't change
      e.preventDefault();
      ref.current?.showModal();
    };
    const dialog = ref.current;
    document.addEventListener("click", open, true);
    // a tap before the page was ready only added #make-page to the address: open now
    if (location.hash === MAKE_PAGE_HREF) dialog?.showModal();
    return () => {
      document.removeEventListener("click", open, true);
      // a page you leave stays mounted: don't come back to an open dialog
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="make-page-title"
      onClose={() => {
        // cleared on close, not on open: development runs the effect above twice
        if (location.hash === MAKE_PAGE_HREF) history.replaceState(history.state, "", location.pathname + location.search);
      }}
      // a click on the dialog itself is a click on the backdrop
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[min(92vw,22rem)] rounded-3xl border border-line bg-surface p-0 text-ink shadow-lift backdrop:bg-black/60"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id="make-page-title" className="display text-[22px] font-semibold leading-tight tracking-[-0.02em]">{title}</h2>
          <button type="button" aria-label={close} onClick={() => ref.current?.close()} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {options.map((o) => {
            const Icon = ICONS[o.app];
            return (
              <li key={o.app}>
                <a
                  href={o.href}
                  target={o.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  onClick={() => {
                    if (o.app !== "WhatsApp") navigator.clipboard?.writeText(message).catch(() => {});
                    ref.current?.close();
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3 transition hover:border-accent hover:bg-glass active:scale-[0.98]"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Icon className="size-[18px]" /></span>
                  <span className="leading-tight">
                    <span className="block font-semibold">{o.app}</span>
                    <span className="block text-[13px] text-muted">{o.detail}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-center text-[12.5px] text-muted">{hint}</p>
      </div>
    </dialog>
  );
}
