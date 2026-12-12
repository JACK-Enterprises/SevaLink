"use client";

import Link from "next/link";
import { ChevronRight, Heart } from "lucide-react";
import { fromPrice, serviceNames } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { WorkerCard } from "@shared/types";
import { Avatar, Rating, Verified, cx } from "./ui";

export function WorkerRow({ w, category, selected }: { w: WorkerCard; category?: string; selected?: boolean }) {
  const { categories } = useSession();
  const price = fromPrice(w.rates, category);
  return (
    <Link href={`/customer/worker?id=${w.id}`} className={cx("flex items-center gap-3 rounded-card border-2 border-ink p-3.5 hover:bg-brand-tint", selected ? "bg-brand-tint" : "bg-white")}>
      <Avatar name={w.name} photoId={w.photoId} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-bold">{w.name}</span>
          {w.favourite && <Heart aria-label="Favourite" className="size-4 shrink-0 fill-maroon text-maroon" />}
        </span>
        <span className="block truncate text-sm text-ink-2">{serviceNames(w.rates, categories)}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Rating value={w.rating} count={w.reviews} />
          {w.badges.id && <Verified />}
        </span>
      </span>
      {price && (
        <span className="tabular shrink-0 text-right">
          <span className="block text-lg leading-tight font-bold">{price.amount}</span>
          <span className="block text-sm text-ink-2">{price.unit}</span>
          {w.km != null && <span className="block text-sm font-semibold">{w.km} km</span>}
        </span>
      )}
      <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-2" />
    </Link>
  );
}
