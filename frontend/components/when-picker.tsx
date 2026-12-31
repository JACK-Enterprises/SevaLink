"use client";

import { useState } from "react";
import { useLang, useT } from "@/lib/i18n";
import { Field, cx, inputClass } from "./ui";

/** India time, whatever the phone is set to. */
const IST = 5.5 * 3600_000;
const DAY = 86400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** Half-hour times on one day that fall inside the worker's hours and are far enough ahead. */
export function slotsFor(date: string, days: number[], start: string, end: string, now = Date.now()) {
  if (!days.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return [];
  const from = minutes(start);
  const to = minutes(end);
  const slots: string[] = [];
  for (let m = 0; m < 24 * 60; m += 30) {
    // Hours may run past midnight, such as 18:00 to 02:00.
    const open = from <= to ? m >= from && m <= to : m >= from || m <= to;
    const time = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    if (open && Date.parse(`${date}T${time}:00+05:30`) - now > 35 * 60_000) slots.push(time);
  }
  return slots;
}

const chip = (on: boolean) => cx("rounded-control border-2 border-ink px-2 font-bold", on ? "bg-brand" : "bg-white hover:bg-brand-tint");

/** Pick a day, then a time. The value is "YYYY-MM-DDTHH:MM" in India time. */
export function WhenPicker({ days, start, end, value, onChange }: { days: number[]; start: string; end: string; value: string; onChange: (v: string) => void }) {
  const t = useT();
  const { locale } = useLang();
  const today = iso(Date.now() + IST).slice(0, 10);
  const next = Array.from({ length: 14 }, (_, i) => iso(Date.parse(today) + i * DAY).slice(0, 10)).filter((d) => slotsFor(d, days, start, end).length);
  const [date, setDate] = useState(value.slice(0, 10) || next[0] || today);
  const slots = slotsFor(date, days, start, end);
  const label = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const pickDay = (d: string) => {
    setDate(d);
    onChange("");
  };
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold">{t("Which day?")}</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {next.slice(0, 8).map((d) => (
            <button key={d} type="button" aria-pressed={date === d} onClick={() => pickDay(d)} className={cx(chip(date === d), "min-h-12 text-sm leading-tight")}>{label(d)}</button>
          ))}
        </div>
      </fieldset>
      <Field label={t("Or choose another date")}>
        <input type="date" className={inputClass} min={today} max={iso(Date.parse(today) + 59 * DAY).slice(0, 10)} value={date} onChange={(e) => e.target.value && pickDay(e.target.value)} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-bold">{t("What time?")}</legend>
        {slots.length ? (
          <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto p-0.5">
            {slots.map((s) => (
              <button key={s} type="button" aria-pressed={value === `${date}T${s}`} onClick={() => onChange(`${date}T${s}`)} className={cx(chip(value === `${date}T${s}`), "tabular min-h-11 text-sm")}>{s}</button>
            ))}
          </div>
        ) : (
          <p className="font-semibold text-bad">{t("No free time on this day. Pick another day.")}</p>
        )}
      </fieldset>
      <p className="text-sm text-ink-2">{t("Works from {a} to {b}. India time.", { a: start, b: end })}</p>
    </div>
  );
}
