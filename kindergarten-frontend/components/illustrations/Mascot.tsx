import type { Mascot as Kind } from "@/types";

const ink = "#2d2a4a";

/** Shared face, so the whole family reads as one set of characters. */
function Face({ x = 100, y = 108, gap = 22 }: { x?: number; y?: number; gap?: number }) {
  return (
    <g>
      {[-gap, gap].map((dx) => (
        <g key={dx}>
          <ellipse cx={x + dx} cy={y} rx="7" ry="9" fill={ink} />
          <circle cx={x + dx + 2.5} cy={y - 3.5} r="2.8" fill="#fff" />
          <ellipse cx={x + dx * 1.65} cy={y + 14} rx="9" ry="5.5" fill="#f58fb0" opacity="0.55" />
        </g>
      ))}
      <path d={`M${x - 9} ${y + 13} q9 10 18 0`} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

const antennae = (
  <g stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round">
    <path d="M82 58 C74 36 62 30 54 32" />
    <path d="M118 58 C126 36 138 30 146 32" />
    <circle cx="54" cy="32" r="6" fill={ink} />
    <circle cx="146" cy="32" r="6" fill={ink} />
  </g>
);

function Bee() {
  return (
    <>
      <g fill="#d7ecfb" stroke="#9cc9ee" strokeWidth="3">
        <ellipse cx="50" cy="90" rx="34" ry="24" transform="rotate(28 50 90)" />
        <ellipse cx="150" cy="90" rx="34" ry="24" transform="rotate(-28 150 90)" />
      </g>
      {antennae}
      <ellipse cx="100" cy="118" rx="58" ry="62" fill="#ffd45c" />
      <path d="M50 148 q50 18 100 0 q-6 14 -18 22 q-32 8 -64 0 q-12 -8 -18 -22z" fill={ink} />
      <path d="M68 66 q32 -18 64 0 q-32 -6 -64 0z" fill={ink} />
      <Face />
    </>
  );
}

function Butterfly() {
  return (
    <>
      <g fill="#b9a8f0">
        <path d="M92 108 C40 34 8 50 18 92 C24 118 60 122 92 112z" />
        <path d="M108 108 C160 34 192 50 182 92 C176 118 140 122 108 112z" />
      </g>
      <g fill="#f7a9c4">
        <path d="M92 116 C46 112 24 140 42 162 C60 182 86 156 94 128z" />
        <path d="M108 116 C154 112 176 140 158 162 C140 182 114 156 106 128z" />
      </g>
      <g fill="#fff" opacity="0.75">
        <circle cx="44" cy="80" r="10" /><circle cx="156" cy="80" r="10" /><circle cx="56" cy="148" r="6" /><circle cx="144" cy="148" r="6" />
      </g>
      {antennae}
      <ellipse cx="100" cy="142" rx="20" ry="36" fill="#6d5bc4" />
      <circle cx="100" cy="95" r="42" fill="#ffe2cc" />
      <Face y={94} gap={17} />
    </>
  );
}

function Ladybug() {
  return (
    <>
      {antennae}
      <ellipse cx="100" cy="122" rx="66" ry="60" fill="#f3707b" />
      <path d="M100 100 V182" stroke={ink} strokeWidth="4" />
      <g fill={ink}>
        <circle cx="60" cy="126" r="10" /><circle cx="140" cy="126" r="10" /><circle cx="74" cy="158" r="8" /><circle cx="126" cy="158" r="8" />
      </g>
      <circle cx="100" cy="90" r="42" fill="#ffe2cc" />
      <path d="M58 88 a42 42 0 0 1 84 0 q-42 -26 -84 0z" fill={ink} />
      <Face y={94} gap={17} />
    </>
  );
}

function Bunny() {
  return (
    <>
      <g fill="#fff" stroke="#d9c8e8" strokeWidth="4">
        <ellipse cx="72" cy="52" rx="18" ry="46" transform="rotate(-10 72 52)" />
        <ellipse cx="128" cy="52" rx="18" ry="46" transform="rotate(10 128 52)" />
      </g>
      <g fill="#f9c9da">
        <ellipse cx="72" cy="52" rx="8" ry="32" transform="rotate(-10 72 52)" />
        <ellipse cx="128" cy="52" rx="8" ry="32" transform="rotate(10 128 52)" />
      </g>
      <ellipse cx="100" cy="126" rx="60" ry="56" fill="#fff" stroke="#d9c8e8" strokeWidth="4" />
      <Face y={116} />
      <ellipse cx="100" cy="124" rx="6" ry="4.5" fill="#e77fa4" />
      <path d="M78 170 q22 14 44 0" stroke="#8fd3b4" strokeWidth="10" fill="none" strokeLinecap="round" />
    </>
  );
}

function Bear() {
  return (
    <>
      <g fill="#c9906b">
        <circle cx="52" cy="62" r="26" /><circle cx="148" cy="62" r="26" />
      </g>
      <g fill="#f3c9a8">
        <circle cx="52" cy="62" r="12" /><circle cx="148" cy="62" r="12" />
      </g>
      <circle cx="100" cy="112" r="66" fill="#c9906b" />
      <ellipse cx="100" cy="134" rx="30" ry="24" fill="#f9e0c8" />
      <Face y={102} gap={24} />
      <ellipse cx="100" cy="116" rx="9" ry="6.5" fill={ink} />
    </>
  );
}

const characters: Record<Kind, () => React.JSX.Element> = { Bee, Butterfly, Ladybug, Bunny, Bear };

export const mascotTheme: Record<Kind, { bg: string; soft: string; name: string }> = {
  Bee: { bg: "bg-butter", soft: "bg-butter-soft", name: "Albinuța" },
  Butterfly: { bg: "bg-lavender", soft: "bg-lavender-soft", name: "Fluturașul" },
  Ladybug: { bg: "bg-pink", soft: "bg-pink-soft", name: "Buburuza" },
  Bunny: { bg: "bg-mint", soft: "bg-mint-soft", name: "Iepurașul" },
  Bear: { bg: "bg-peach", soft: "bg-peach-soft", name: "Ursulețul" },
};

export function Mascot({ kind, className, title, ...box }:
  { kind: Kind; className?: string; title?: string; x?: number; y?: number; width?: number; height?: number }) {
  const Character = characters[kind] ?? Bee;
  return (
    <svg {...box} viewBox="0 0 200 200" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <Character />
    </svg>
  );
}
