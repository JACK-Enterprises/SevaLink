"use client";

import { cx } from "./ui";

/** Six boxes drawn over one real input, so paste and SMS autofill work. */
export function OtpInput({ value, onChange, label, error, disabled }: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  error?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        disabled={disabled}
        aria-invalid={error}
        className="peer absolute inset-0 z-10 h-full w-full opacity-0"
      />
      <span aria-hidden className="grid grid-cols-6 gap-2 rounded-lg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={cx("tabular grid h-14 place-items-center rounded-lg border-2 text-2xl font-extrabold", error ? "border-bad bg-bad-tint" : i === value.length && !disabled ? "border-ink bg-brand" : "border-ink bg-white")}>
            {value[i] ?? ""}
          </span>
        ))}
      </span>
    </label>
  );
}
