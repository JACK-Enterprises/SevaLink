// Flat drawings that stand in for portfolio photos until workers upload real ones.
const grounds = { switchboard: "bg-lavender", fan: "bg-mustard", ac: "bg-cobalt" };

const scenes = {
  switchboard: (
    <>
      <rect x="34" y="18" width="92" height="64" rx="8" fill="#fff" stroke="#000" strokeWidth="2.5" />
      {[46, 68, 90].map((x, i) => (
        <g key={x}>
          <rect x={x} y="30" width="16" height="26" rx="4" fill="#f3f3f1" />
          <rect x={x + 3} y={i === 1 ? 43 : 33} width="10" height="10" rx="2" fill="#000" />
        </g>
      ))}
      <circle cx="56" cy="69" r="5" fill="#000" />
      <circle cx="80" cy="69" r="5" fill="#000" />
      <rect x="96" y="64" width="18" height="10" rx="3" fill="#d2e823" />
    </>
  ),
  fan: (
    <>
      <rect x="76" y="0" width="8" height="38" fill="#000" />
      <g fill="#fff" stroke="#000" strokeWidth="2.5">
        <rect x="14" y="44" width="56" height="14" rx="7" />
        <rect x="90" y="44" width="56" height="14" rx="7" />
        <rect x="73" y="58" width="14" height="36" rx="7" />
      </g>
      <circle cx="80" cy="51" r="17" fill="#000" />
      <circle cx="80" cy="51" r="6" fill="#d2e823" />
    </>
  ),
  ac: (
    <>
      <rect x="20" y="22" width="120" height="40" rx="10" fill="#fff" stroke="#000" strokeWidth="2.5" />
      <rect x="32" y="48" width="96" height="5" rx="2.5" fill="#000" />
      <circle cx="124" cy="34" r="4" fill="#d2e823" />
      <g stroke="#000" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M52 72q8 8 0 18" />
        <path d="M80 72q8 8 0 18" />
        <path d="M108 72q8 8 0 18" />
      </g>
    </>
  ),
};

export function WorkArt({ kind, label }: { kind: keyof typeof scenes; label: string }) {
  return (
    <svg viewBox="0 0 160 100" role="img" aria-label={`Drawing: ${label}`} className={`block aspect-[8/5] w-full rounded-control border-2 border-ink ${grounds[kind]}`} preserveAspectRatio="xMidYMid slice">
      {scenes[kind]}
    </svg>
  );
}
