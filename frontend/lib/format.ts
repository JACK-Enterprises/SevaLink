import type { Category, Rate, Unit } from "@shared/types";
import { UNITS, unitLabel } from "@shared/types";
import { inr } from "@shared/money";

export const when = (iso: string, locale = "en-IN") =>
  new Date(iso).toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** The worker's lowest price, in words: "₹300 per hour". */
export function fromPrice(rates: Rate[], categoryId = "") {
  let best: { amount: number; unit: Unit } | null = null;
  for (const r of rates)
    if (!categoryId || r.categoryId === categoryId)
      for (const unit of UNITS) {
        const amount = r[unit];
        if (amount != null && (!best || amount < best.amount)) best = { amount, unit };
      }
  return best ? { amount: inr(best.amount), unit: unitLabel[best.unit] } : null;
}

export const serviceNames = (rates: Rate[], categories: Category[]) =>
  rates.map((r) => categories.find((c) => c.id === r.categoryId)?.name).filter(Boolean).join(", ");

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
