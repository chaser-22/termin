"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

type Mode = "top" | "shown" | "hidden";

// Just the corners: the logo on the left, language, sign in and sign up on the right.
// At the top of the page there is no bar at all, so the headline and the demo get the
// whole screen. Scrolling down slides it away; scrolling up a little brings it back as
// a slim glass bar, so sign in and sign up are always one flick away. Tabbing into it
// with a keyboard brings it back too. On every load it fades in from just above.
export function PillHeader({ brand, controls, cta }: { brand: ReactNode; controls: ReactNode; cta: ReactNode }) {
  const [mode, setMode] = useState<Mode>("top");
  const lastY = useRef(0);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 40) setMode("top");
      // Never hide around something a keyboard user is on
      else if (y > lastY.current + 6 && !bar.current?.querySelector(":focus-visible")) setMode("hidden");
      else if (y < lastY.current - 6) setMode("shown");
      if (Math.abs(y - lastY.current) > 6 || y < 40) lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onFocus = (e: FocusEvent) => {
    if (e.target.matches(":focus-visible")) setMode((m) => (m === "hidden" ? "shown" : m));
  };

  return (
    <header
      ref={bar}
      onFocus={onFocus}
      data-mode={mode}
      className="group/bar sticky top-0 z-40 w-full border-b border-transparent transition-[translate,opacity,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] starting:-translate-y-3 starting:opacity-0 motion-reduce:transition-none data-[mode=hidden]:-translate-y-[110%] data-[mode=shown]:border-line/50 data-[mode=shown]:bg-[color-mix(in_srgb,var(--surface)_82%,transparent)] data-[mode=shown]:shadow-soft data-[mode=shown]:backdrop-blur-xl data-[mode=shown]:backdrop-saturate-150"
      style={{ viewTransitionName: "app-header" }}
    >
      <div className="mx-auto flex w-full max-w-[1560px] items-center justify-between gap-3 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2 transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:px-8 lg:pt-5 lg:pb-3 lg:group-data-[mode=shown]/bar:pt-3">
        {brand}
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-2.5">
          {controls}
          {cta}
        </div>
      </div>
    </header>
  );
}
