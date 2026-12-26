import { Mascot } from "./Mascot";

const cx = 455;
const floor = 560;
const spring = 410; // where the straight legs end and the arches begin

const arch = (outer: number, inner: number) =>
  `M${cx - outer} ${floor}V${spring}A${outer} ${outer} 0 0 1 ${cx + outer} ${spring}V${floor}H${cx + inner}V${spring}A${inner} ${inner} 0 0 0 ${cx - inner} ${spring}V${floor}Z`;

/** Painted wood: face, and the darker side turned away from the light on the left. */
const rings = [["#ee5f48", "#c44531"], ["#fff8e6", "#dccb9d"], ["#3f7fd6", "#2b60ab"], ["#4fae86", "#368463"]];
const width = 56;

/** A stacking rainbow with the mascot family. A photo chosen in the CMS fills the doorway. */
export function HeroScene({ image }: { image?: string }) {
  const shown = image ? rings.slice(0, 2) : rings;
  const door = 322 - shown.length * width;
  return (
    <svg viewBox="0 0 800 560" className="hero-scene relative z-10 block w-full overflow-visible" role={image ? "img" : undefined}
      aria-label={image ? "Viața în grădiniță" : undefined} aria-hidden={image ? undefined : true}>
      <g fill="#c98f14" opacity="0.45">
        <path d={`M${cx - 322} ${floor}H${cx + 322}l58 26H${cx - 262}Z`} />
        <path d={`M4 ${floor}h118l34 20H40Z`} />
      </g>
      {image && (
        <>
          <clipPath id="usa"><path d={`M${cx - door} ${floor}V${spring}A${door} ${door} 0 0 1 ${cx + door} ${spring}V${floor}Z`} /></clipPath>
          <image href={image} x={cx - door} y={spring - door} width={door * 2} height={door + floor - spring} preserveAspectRatio="xMidYMid slice" clipPath="url(#usa)" />
        </>
      )}
      {shown.map(([face, side], i) => {
        const outer = 322 - i * width;
        return (
          <g key={face} className="anim-stack" style={{ animationDelay: `${(shown.length - i) * 110}ms` }}>
            <path d={arch(outer, outer - width)} fill={side} transform="translate(11 0)" />
            <path d={arch(outer, outer - width)} fill={face} />
            <path d={`M${cx - outer + 9} ${spring}A${outer - 9} ${outer - 9} 0 0 1 ${cx - 20} ${spring - outer + 9}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.4" />
          </g>
        );
      })}

      {/* Building blocks on the left. */}
      <g>
        <path d="M118 448h12v112h-12z" fill="#2b60ab" />
        <path d="M6 448h112v112H6z" fill="#3f7fd6" />
        <circle cx="62" cy="504" r="30" fill="#2b60ab" />
        <path d="M37 520a30 30 0 1 1 55-16 32 32 0 0 0-55 16z" fill="#1f4a8a" />
        <path d="M112 448 74 366l10-2 44 84z" fill="#c44531" />
        <path d="M8 448 66 366q4-6 8 0l40 82z" fill="#ee5f48" />
      </g>

      {!image && <g className="anim-bob" style={{ animationDelay: "-3s" }}><Mascot kind="Bunny" x={376} y={404} width={158} height={158} /></g>}
      <g className="anim-bob" style={{ animationDelay: "-1s" }}><Mascot kind="Bee" x={70} y={70} width={150} height={150} /></g>
      <g className="anim-bob" style={{ animationDelay: "-2s" }}><Mascot kind="Butterfly" x={590} y={10} width={150} height={150} /></g>
      <Mascot kind="Bear" x={150} y={382} width={196} height={196} />
      <Mascot kind="Ladybug" x={620} y={428} width={150} height={150} />
    </svg>
  );
}
