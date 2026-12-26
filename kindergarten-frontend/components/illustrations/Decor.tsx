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
