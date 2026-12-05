"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Camera, Check, Copy, MessageCircle, X } from "lucide-react";
import { CONTACT_LINKS } from "@/lib/contact";
import { markOnboarding, requestContinue } from "./actions";

/** The big "Copy booking link" button and the WhatsApp share next to it. */
export function ShareLink({ url, t, compact }: { url: string; t: { copyLink: string; copied: string; shareWhatsapp: string; whatsappText: string }; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={compact ? "flex gap-2" : "space-y-2.5"}>
      <button
        type="button"
        className={compact ? "btn-primary btn-sm" : "btn-primary w-full h-14 text-base"}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
            markOnboarding("shared");
          } catch {}
        }}
      >
        {copied ? <Check key="done" className="size-5 animate-pop" /> : <Copy key="copy" className="size-5 animate-pop-in" />}{" "}
        <span key={String(copied)} className="animate-pop-in">{copied ? t.copied : t.copyLink}</span>
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${t.whatsappText} ${url}`)}`}
        target="_blank"
        rel="noreferrer"
        onClick={() => markOnboarding("shared")}
        className={compact ? "btn-secondary btn-sm" : "btn-ghost w-full h-11"}
      >
        <MessageCircle className="size-4" /> {t.shareWhatsapp}
      </a>
    </div>
  );
}

const HIDE_KEY = "termin:checklist-hidden";

/** Lets the owner tuck the checklist away; it is never required. */
export function ChecklistHide({ label, children }: { label: string; children: React.ReactNode }) {
  const stored = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(HIDE_KEY);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [hidden, setHidden] = useState(false);
  // Folding shut first, then gone (removed once the fold has finished)
  const [folding, setFolding] = useState(false);
  // Remembered only once it's gone: the stored value hides it on the very next render
  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem(HIDE_KEY, "1");
    } catch {}
  };
  if (hidden || stored) return null;
  return (
    <div className="fold" data-open={folding ? undefined : ""} onTransitionEnd={(e) => folding && e.target === e.currentTarget && e.propertyName === "grid-template-rows" && hide()}>
      {/* Room below and above for the card's shadow, which the fold would otherwise clip
          (not at the sides: that would push past the page edge on small phones) */}
      <div className="relative -my-6 py-6">
        <button
          type="button"
          aria-label={label}
          className="close-x absolute right-2 top-8 grid size-8 place-items-center rounded-full text-muted hover:text-ink hover:bg-surface-2"
          onClick={() => {
            setFolding(true);
            // Less motion: no transition runs, so don't wait for one
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) hide();
          }}
        >
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

/** Ticks "check your services" once the Services page has been opened. */
export function MarkServicesSeen() {
  useEffect(() => {
    markOnboarding("services");
  }, []);
  return null;
}

/** "Continue with Termin": records the request, then offers WhatsApp/Instagram to reach you. */
export function ContinueButton({ requested, message, t }: { requested: boolean; message: string; t: { continue: string; continueSent: string } }) {
  const [sent, setSent] = useState(requested);
  if (sent) {
    return (
      <div className="space-y-3 animate-pop-in">
        <p className="font-medium">{t.continueSent}</p>
        <div className="flex gap-2">
          <a href={`${CONTACT_LINKS.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="btn-primary flex-1">
            <MessageCircle className="size-4" /> WhatsApp
          </a>
          <a href={CONTACT_LINKS.instagram} target="_blank" rel="noreferrer" className="btn-secondary flex-1">
            <Camera className="size-4" /> Instagram
          </a>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      className="btn-primary w-full h-12"
      onClick={() => {
        setSent(true);
        requestContinue();
      }}
    >
      {t.continue}
    </button>
  );
}
