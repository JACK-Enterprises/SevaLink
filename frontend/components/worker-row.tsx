"use client";

import Link from "next/link";
import { ChevronRight, Heart } from "lucide-react";
import { fromPrice } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { WorkerCard } from "@shared/types";
import { Avatar, Rating, Verified, cx } from "./ui";

export function WorkerRow({ w, category, selected }: { w: WorkerCard; category?: string; selected?: boolean }) {
  const { categories } = useSession();
  const t = useT();
  const price = fromPrice(w.rates, category);
  const services = w.rates.map((r) => categories.find((c) => c.id === r.categoryId)?.name).filter((n): n is string => Boolean(n)).map((n) => t(n)).join(", ");
  return (
    <Link href={`/customer/worker?id=${w.id}`} className={cx("flex items-start gap-3 rounded-card border-2 border-ink p-3.5 hover:bg-brand-tint", selected ? "bg-brand-tint" : "bg-white")}>
      <Avatar name={w.name} photoId={w.photoId} />
      {/* The price sits on its own line, so it never crowds or cuts off the name. */}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-bold">{w.name}</span>
          {w.favourite && <Heart aria-label={t("Favourite")} className="size-4 shrink-0 fill-bad text-bad" />}
        </span>
        <span className="block truncate text-sm text-ink-2">{services}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Rating value={w.rating} count={w.reviews} />
          {w.badges.id && <Verified />}
        </span>
        {price && (
          <span className="tabular mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-lg leading-tight font-extrabold text-navy">{price.amount}</span>
            <span className="text-sm text-ink-2">{t(price.unit)}</span>
            {w.km != null && <span className="ml-auto rounded-full border-[1.5px] border-ink bg-sky px-2 text-xs leading-5 font-bold">{w.km} km</span>}
          </span>
        )}
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 self-center text-ink-2" />
    </Link>
  );
}
