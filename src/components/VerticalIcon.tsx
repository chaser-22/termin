import type { ReactNode, SVGProps } from "react";
import { Bike, Dumbbell, Store, type LucideProps } from "lucide-react";
import type { Vertical } from "@/lib/verticals";

// Lucide has no tooth, nail polish, barber pole, lotus or padel racket, so those are
// drawn here on the same 24px grid with the same round strokes, and sit beside Lucide's.
function Drawn({ children, size = 24, strokeWidth = 2, ...props }: { children: ReactNode } & LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...(props as SVGProps<SVGSVGElement>)}
    >
      {children}
    </svg>
  );
}

const Tooth = (p: LucideProps) => (
  <Drawn {...p}>
    <path d="M7.5 3C5 3 3.5 5 3.5 7.4c0 2 .8 3.4 1.4 5 .6 1.7.8 3.6 1.2 5.5.3 1.7.9 3.1 2 3.1 1.4 0 1.6-2 2-3.7.3-1.2.8-2.3 1.9-2.3s1.6 1.1 1.9 2.3c.4 1.7.6 3.7 2 3.7 1.1 0 1.7-1.4 2-3.1.4-1.9.6-3.8 1.2-5.5.6-1.6 1.4-3 1.4-5C20.5 5 19 3 16.5 3c-1.8 0-2.6 1-4.5 1S9.3 3 7.5 3Z" />
    <path d="M7.5 7c.3-.9 1-1.4 2-1.5" />
  </Drawn>
);

const NailPolish = (p: LucideProps) => (
  <Drawn {...p}>
    <rect x="9.5" y="2" width="5" height="6.5" rx="1.2" />
    <path d="M8.5 8.5h7" />
    <rect x="6" y="11" width="12" height="11" rx="3" />
    <path d="M9 11V8.5M15 11V8.5" />
    <path d="M9.5 14.5v3.5" />
  </Drawn>
);

const BarberPole = (p: LucideProps) => (
  <Drawn {...p}>
    <rect x="7" y="2" width="10" height="3" rx="1.5" />
    <rect x="7" y="19" width="10" height="3" rx="1.5" />
    <path d="M9 5v14M15 5v14" />
    <path d="m9 9.5 6-3M9 14l6-3M9 18.5l6-3" />
  </Drawn>
);

const Lotus = (p: LucideProps) => (
  <Drawn {...p}>
    <path d="M12 4c2 2.1 3 4.4 3 6.9 0 2.4-1 4.4-3 6.1-2-1.7-3-3.7-3-6.1C9 8.4 10 6.1 12 4Z" />
    <path d="M9.4 9.2C7 8.6 4.8 9 3 10c.4 3.9 3.8 7 9 7" />
    <path d="M14.6 9.2C17 8.6 19.2 9 21 10c-.4 3.9-3.8 7-9 7" />
    <path d="M5 20.5h14" />
  </Drawn>
);

const Padel = (p: LucideProps) => (
  <Drawn {...p}>
    <circle cx="9.5" cy="9.5" r="6.5" />
    <path d="m14.1 14.1 2.4 2.4" />
    <path d="m16.5 16.5 4 4" strokeWidth={3.2} />
    <circle cx="19.2" cy="4.8" r="2" />
    <g fill="currentColor" stroke="none">
      <circle cx="7.2" cy="7.2" r=".9" />
      <circle cx="11.8" cy="7.2" r=".9" />
      <circle cx="9.5" cy="9.5" r=".9" />
      <circle cx="7.2" cy="11.8" r=".9" />
      <circle cx="11.8" cy="11.8" r=".9" />
    </g>
  </Drawn>
);

// Keys stay as they are in verticals.ts and the database; only the drawing changed
const ICONS = { tooth: Tooth, sparkles: NailPolish, scissors: BarberPole, flower: Lotus, dumbbell: Dumbbell, trophy: Padel, bike: Bike, more: Store };

export function VerticalIcon({ icon, ...props }: { icon: Vertical["icon"] | "more" } & LucideProps) {
  const Icon = ICONS[icon];
  return <Icon {...props} />;
}
