type Props = { className?: string };

export const Cloud = ({ className }: Props) => (
  <svg viewBox="0 0 120 70" className={className} aria-hidden fill="currentColor">
    <path d="M30 65a24 24 0 0 1-3-48 30 30 0 0 1 55-4 22 22 0 0 1 14 2 22 22 0 0 1 2 43c-2 5-7 7-12 7z" />
  </svg>
);

export const Star = ({ className }: Props) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden fill="currentColor">
    <path d="M20 3c2 0 4 9 6 10s11 1 11 3-8 7-9 9 3 11 1 12-7-6-9-6-8 7-9 6 1-10 0-12-9-7-8-9 9-1 11-3 4-10 6-10z" />
  </svg>
);

export const Flower = ({ className }: Props) => (
  <svg viewBox="0 0 60 60" className={className} aria-hidden>
    <g fill="currentColor">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="30" cy="15" rx="10" ry="14" transform={`rotate(${a} 30 30)`} />)}
    </g>
    <circle cx="30" cy="30" r="9" fill="#ffd45c" />
  </svg>
);

export const Rainbow = ({ className }: Props) => (
  <svg viewBox="0 0 200 110" className={className} aria-hidden fill="none" strokeWidth="13" strokeLinecap="round">
    {[["#f7a9c4", 90], ["#ffc09f", 76], ["#ffe08a", 62], ["#a8dfc4", 48], ["#a9d3f2", 34]].map(([color, r]) => (
      <path key={r} stroke={color as string} d={`M${100 - (r as number)} 102 a${r} ${r} 0 0 1 ${(r as number) * 2} 0`} />
    ))}
  </svg>
);

/** Organic divider between two page sections. Colour comes from `text-*`. */
export const Wave = ({ className }: Props) => (
  <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className={`block h-10 w-full sm:h-16 ${className ?? ""}`} aria-hidden fill="currentColor">
    <path d="M0 48C180 8 360 8 560 36s400 44 560 24 240-40 320-32v52H0z" />
  </svg>
);
