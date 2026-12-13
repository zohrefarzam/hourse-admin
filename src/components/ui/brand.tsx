// Stallion in currentColor; the crest (mane) is always gold.
export function BrandMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden>
      <g transform="translate(-14 0)">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M192 236C208 170 198 100 148 60Q144 40 136 22Q126 34 121 46C100 56 80 82 64 112C58 124 54 136 58 146C62 156 74 160 84 154C96 150 108 152 120 150C136 148 146 132 142 116C138 160 124 200 108 236ZM108 78Q116 70 126 74Q118 82 108 78Z"
        />
        <path className="fill-gold" d="M154 38C214 80 236 150 226 236H206C216 166 202 104 160 62Z" />
      </g>
    </svg>
  );
}
