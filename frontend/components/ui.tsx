import Link from "next/link";
import type { Stage } from "@shared/types";
import { BadgeCheck, ShieldCheck, Star } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const variants = {
  brand: "bg-brand text-ink hover:bg-brand-press",
  ink: "bg-ink text-white hover:bg-[#222222]",
  line: "bg-white text-ink hover:bg-brand-tint",
  danger: "bg-white text-bad hover:bg-bad-tint",
};

const sizes = { md: "min-h-11 px-5 text-[0.95rem]", lg: "min-h-14 px-7 text-lg", sm: "min-h-9 px-4 text-sm" };

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes; block?: boolean };

const buttonClass = ({ variant = "brand", size = "md", block }: Look, extra?: string) =>
  cx(
    "inline-flex select-none items-center justify-center gap-2 text-center leading-tight rounded-full border-2 border-ink font-bold transition-[background-color,translate] active:translate-y-0.5",
    "disabled:pointer-events-none disabled:border-[#adadad] disabled:bg-ground disabled:text-ink-2",
    variants[variant],
    sizes[size],
    block && "w-full",
    extra,
  );

export function Button({ variant, size, block, className, type = "button", ...p }: Look & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClass({ variant, size, block }, className)} {...p} />;
}

export function ButtonLink({ variant, size, block, className, ...p }: Look & React.ComponentProps<typeof Link>) {
  return <Link className={buttonClass({ variant, size, block }, className)} {...p} />;
}

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-card border-2 border-ink p-5", !/(^| )bg-/.test(className ?? "") && "bg-white", className)} {...p} />;
}

const tones = {
  neutral: "bg-white text-ink",
  good: "bg-forest text-white",
  bad: "bg-maroon text-white",
  warn: "bg-lavender text-ink",
};

export function Tag({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-ink px-2.5 text-[0.78rem] leading-6 font-bold", tones[tone])}>{children}</span>;
}

const avatarTones = ["#d2e823", "#e9c0e9", "#d6a337", "#ebffc5", "#e8efd6", "#ffffff"];

export function Avatar({ name, photoId, size = 48 }: { name: string; photoId?: string | null; size?: number }) {
  if (photoId)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/api/files/${photoId}`} alt="" width={size} height={size} className="shrink-0 rounded-full border-2 border-ink object-cover" style={{ width: size, height: size }} />;
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const tone = avatarTones[(name.charCodeAt(0) + name.length) % avatarTones.length];
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full border-2 border-ink font-extrabold text-ink" style={{ width: size, height: size, background: tone, fontSize: size * 0.34 }}>
      {initials}
    </span>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  if (count === 0) return <span className="text-sm font-semibold text-ink-2">New</span>;
  return (
    <span className="tabular inline-flex items-center gap-1 text-sm">
      <Star aria-hidden className="size-4 fill-mustard text-ink" />
      <b>{value.toFixed(1)}</b>
      <span className="sr-only">stars</span>
      {count !== undefined && <span className="text-ink-2">· {count} {count === 1 ? "rating" : "ratings"}</span>}
    </span>
  );
}

export const Verified = () => (
  <Tag tone="good">
    <BadgeCheck aria-hidden className="size-3.5" /> ID verified
  </Tag>
);

export const PoliceChecked = () => (
  <Tag tone="good">
    <ShieldCheck aria-hidden className="size-3.5" /> Police check
  </Tag>
);

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-ink-2">{hint}</span>}
    </label>
  );
}

export const inputClass = "h-12 w-full rounded-lg border-2 border-ink bg-white px-4 focus:border-[3px] focus:outline-3 focus:outline-offset-2 focus:outline-brand";

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cx("relative h-8 w-14 shrink-0 rounded-full border-2 border-ink transition-colors", checked ? "bg-brand" : "bg-[#adadad]")}>
      <span className={cx("absolute top-[3px] left-[3px] size-[22px] rounded-full bg-ink transition-transform", checked && "translate-x-6")} />
    </button>
  );
}

export function Row({ label, value, strong }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cx("flex items-baseline justify-between gap-4 py-1.5", strong && "text-lg font-extrabold")}>
      <span className={strong ? undefined : "text-ink-2"}>{label}</span>
      <span className="tabular text-right font-bold">{value}</span>
    </div>
  );
}

export const stageTone = (s: Stage) => (s === "completed" ? "good" : s === "disputed" || s === "rejected" || s === "cancelled" ? "bad" : "warn");

export const ErrorNote = ({ children }: { children: React.ReactNode }) => (
  <p role="alert" className="rounded-control border-2 border-ink bg-bad-tint p-3 font-bold text-bad">{children}</p>
);

export const Loading = () => (
  <p role="status" className="animate-pulse rounded-card border-2 border-ink bg-white p-5 font-semibold text-ink-2">Loading…</p>
);
