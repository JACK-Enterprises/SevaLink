import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { categoryName, type Worker } from "@/lib/data";
import { inr } from "@shared/money";
import { Avatar, Rating, Verified, cx } from "./ui";

export function WorkerRow({ w, selected }: { w: Worker; selected?: boolean }) {
  return (
    <Link href={`/client/worker/${w.id}`} className={cx("flex items-center gap-3 rounded-card border-2 border-ink p-3.5 hover:bg-brand-tint", selected ? "bg-brand-tint" : "bg-white")}>
      <Avatar name={w.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{w.name}</span>
        <span className="block truncate text-sm text-ink-2">{w.categories.map(categoryName).join(", ")}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Rating value={w.rating} jobs={w.jobs} />
          <Verified />
        </span>
      </span>
      <span className="tabular shrink-0 text-right">
        <span className="block text-lg leading-tight font-bold">{inr(w.rate)}</span>
        <span className="block text-sm text-ink-2">visit from</span>
        <span className="block text-sm font-semibold">{w.km} km</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-2" />
    </Link>
  );
}
