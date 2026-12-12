import Link from "next/link";

export function Logo({ href = "/", size = 34 }: { href?: string; size?: number }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-lg" aria-label="LabourSathi home">
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <rect x="2" y="2" width="44" height="44" rx="14" fill="#d2e823" stroke="#000" strokeWidth="3.5" />
        <g fill="none" stroke="#000" strokeWidth="4.5" strokeLinecap="round">
          <path d="M21 31l-3 3a6.4 6.4 0 0 1-9-9l6-6a6.4 6.4 0 0 1 9 0" />
          <path d="M27 17l3-3a6.4 6.4 0 0 1 9 9l-6 6a6.4 6.4 0 0 1-9 0" />
        </g>
      </svg>
      <span className="text-[1.35rem] leading-none font-extrabold tracking-[-0.043em]">LabourSathi</span>
    </Link>
  );
}
