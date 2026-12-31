import Link from "next/link";

/** A worker's hard hat (skill and tools) over a tick (checked and trusted). */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="shrink-0">
      <rect width="48" height="48" rx="13" fill="#0b1a5c" />
      <path d="M12 24c0-7 4.2-11.6 9-12.6V9.5A1.5 1.5 0 0 1 22.500 8h3A1.500 1.500 0 0 1 27 9.500v1.900c4.800 1 9 5.600 9 12.600Z" fill="#f5b301" />
      <path d="M24 9v10" stroke="#0b1a5c" strokeWidth="2.400" strokeLinecap="round" />
      <rect x="8" y="24" width="32" height="4.500" rx="2.250" fill="#f5b301" />
      <path d="m16.500 34.500 5 5 10-9" fill="none" stroke="#fff" strokeWidth="4.200" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/", size = 34 }: { href?: string; size?: number }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2 rounded-lg" aria-label="LabourSathi home">
      <Mark size={size} />
      <span className="text-[1.3rem] leading-none font-extrabold tracking-[-0.043em] text-navy">
        Labour<span className="text-royal">Sathi</span>
      </span>
    </Link>
  );
}
