"use client";

import Link from "next/link";
import { useState } from "react";
import { useLoad } from "@/lib/api";
import { when } from "@/lib/format";
import { inr } from "@shared/money";
import { isOpen, stageLabel, type BookingRow, type Side } from "@shared/types";
import { Card, ErrorNote, Loading, Tag, cx, stageTone } from "./ui";

export const bookingHref = (side: Side, id: string) => (side === "customer" ? `/customer/booking?id=${id}` : `/worker/job?id=${id}`);

export function BookingItem({ b, side }: { b: BookingRow; side: Side }) {
  return (
    <Link href={bookingHref(side, b.id)} className="block rounded-card border-2 border-ink bg-white p-4 hover:bg-brand-tint">
      <span className="flex items-start justify-between gap-3">
        <span className="font-bold">{b.categoryName}</span>
        <Tag tone={stageTone(b.state)}>{stageLabel[b.state]}</Tag>
      </span>
      <span className="block text-ink-2">{b.other} · {b.kind === "instant" ? "Now" : when(b.when)}</span>
      <span className="mt-1 flex items-center justify-between gap-2">
        <span className="tabular text-lg font-bold">{inr(b.price)}</span>
        {b.emergency && <Tag tone="bad">Emergency</Tag>}
      </span>
    </Link>
  );
}

/** Active and past bookings, for either side. */
export function BookingList({ side }: { side: Side }) {
  const { data, error } = useLoad<BookingRow[]>("bookings", 5000);
  const [tab, setTab] = useState<"Active" | "Past">("Active");
  const list = data?.filter((b) => isOpen(b.state) === (tab === "Active"));
  return (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-ink bg-white p-1">
        {(["Active", "Past"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cx("h-10 rounded-full border-2 font-bold", tab === t ? "border-ink bg-brand" : "border-transparent")}>{t}</button>
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!list ? (
        !error && <Loading />
      ) : list.length ? (
        <ul className="space-y-2">{list.map((b) => <li key={b.id}><BookingItem b={b} side={side} /></li>)}</ul>
      ) : (
        <Card>
          <p className="font-bold">{tab === "Active" ? "No active bookings." : "Nothing finished yet."}</p>
          <p className="text-ink-2">{side === "customer" ? "Find a worker to make your first booking." : "Requests from customers appear here."}</p>
        </Card>
      )}
    </>
  );
}
