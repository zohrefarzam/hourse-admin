import type { SVGProps } from "react";

export type NavIcon = (props: SVGProps<SVGSVGElement>) => React.ReactElement;

function Base({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" {...props}>
      {children}
    </svg>
  );
}

export const OverviewIcon: NavIcon = (props) => (
  <Base {...props}>
    <path d="M4.5 18.5a8 8 0 1 1 15 0" />
    <path d="M12 15l3.2-4.2" />
    <circle cx="12" cy="15" r="1.3" className="fill-gold" stroke="none" />
  </Base>
);

// Drawn on the logo's 256 grid; stroke 17 there equals 1.6 on a 24 grid.
export const HorseIcon: NavIcon = (props) => (
  <svg viewBox="0 0 256 256" fill="none" stroke="currentColor" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M192 236C208 170 198 100 148 60Q144 40 136 22Q126 34 121 46C100 56 80 82 64 112C58 124 54 136 58 146C62 156 74 160 84 154C96 150 108 152 120 150C136 148 146 132 142 116C138 160 124 200 108 236" />
    <path className="stroke-gold" d="M166 52C214 92 230 160 222 222" />
    <circle cx="116" cy="76" r="9" fill="currentColor" stroke="none" />
  </svg>
);

export const StudbookIcon: NavIcon = (props) => (
  <Base {...props}>
    <path d="M5 20V5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5 2.5 2.5 0 0 0 7.5 22H19" />
    <path d="M10 13.5l.4-3.5a1.6 1.6 0 0 1 3.2 0l.4 3.5" />
  </Base>
);

export const PedigreeIcon: NavIcon = (props) => (
  <Base {...props}>
    <circle cx="19" cy="12" r="2.2" />
    <circle cx="5.5" cy="5.5" r="2.2" />
    <circle cx="5.5" cy="18.5" r="2.2" className="stroke-gold" />
    <path d="M16.8 12H12.5M7.7 5.5h4.8v13H7.7" />
  </Base>
);

export const CollectIcon: NavIcon = (props) => (
  <Base {...props}>
    <ellipse cx="9.5" cy="5.5" rx="6" ry="2.5" />
    <path d="M3.5 5.5v13c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-13M3.5 12c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5" />
    <path d="M20 3.5v7.5M18 9l2 2 2-2" />
  </Base>
);
