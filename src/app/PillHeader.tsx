"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

type Mode = "top" | "shown" | "hidden";

// Just the corners: the logo on the left, language, sign in and sign up on the right.
// At the top of the page there is no bar at all, so the headline and the demo get the
// whole screen. Scrolling down slides it away; scrolling up a little brings it back as
// a floating glass pill, so sign in and sign up are always one flick away. Tabbing into it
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
      className="group/bar sticky top-0 z-40 w-full px-3 pt-3 transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] starting:-translate-y-3 starting:opacity-0 motion-reduce:transition-none data-[mode=hidden]:-translate-y-[130%] lg:px-6 lg:pt-4"
      style={{ viewTransitionName: "app-header" }}
    >
      {/* the pill: invisible at the top of the page, a floating glass capsule once it comes back */}
      <div className="mx-auto flex w-full max-w-[1560px] items-center justify-between gap-1.5 rounded-full border border-transparent px-2 py-2 min-[360px]:gap-3 min-[360px]:px-3 transition-[max-width,background-color,border-color,box-shadow,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[mode=shown]/bar:max-w-[1000px] group-data-[mode=shown]/bar:border-line/60 group-data-[mode=shown]/bar:bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] group-data-[mode=shown]/bar:pl-4 min-[360px]:group-data-[mode=shown]/bar:pl-5 group-data-[mode=shown]/bar:shadow-[0_18px_40px_-18px_rgb(var(--shadow-color)/0.55)] group-data-[mode=shown]/bar:backdrop-blur-xl group-data-[mode=shown]/bar:backdrop-saturate-150 lg:px-5 lg:py-2.5 lg:group-data-[mode=shown]/bar:pl-6">
        {brand}
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-2.5">
          {controls}
          {cta}
        </div>
      </div>
    </header>
  );
}
