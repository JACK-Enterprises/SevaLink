"use client";

import Link from "next/link";
import { useState } from "react";
import { Clock, MapPin, RotateCcw } from "lucide-react";
import { useLoad } from "@/lib/api";
import { when } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { inr } from "@shared/money";
import { isOpen, stageLabel, type BookingRow, type Side } from "@shared/types";
import { againHref } from "./job-extras";
import { ButtonLink, Card, ErrorNote, Loading, Tag, cx, stageTone } from "./ui";

export const bookingHref = (side: Side, id: string) => (side === "customer" ? `/customer/booking?id=${id}` : `/worker/job?id=${id}`);

export function BookingItem({ b, side }: { b: BookingRow; side: Side }) {
  const t = useT();
  const { locale } = useLang();
  const length = b.unit === "fixed" ? t("One job") : t(b.unit === "hourly" ? "{n} hours" : "{n} days", { n: b.units });
  return (
    <Link href={bookingHref(side, b.id)} className="block rounded-card border-2 border-ink bg-white p-4 hover:bg-brand-tint">
      <span className="flex flex-wrap items-start justify-between gap-2">
        <span className="font-bold">{t(b.categoryName)}</span>
        <Tag tone={stageTone(b.state)}>{t(stageLabel[b.state])}</Tag>
      </span>
      <span className="block text-ink-2">{b.other} · {b.kind === "instant" ? t("Now") : when(b.when, locale)}</span>
      {side === "worker" && (
        <span className="mt-2 flex flex-wrap gap-2">
          {b.km != null && <Tag><MapPin aria-hidden className="size-3.5" /> {t("{km} km away", { km: b.km })}</Tag>}
          <Tag><Clock aria-hidden className="size-3.5" /> {length}</Tag>
        </span>
      )}
      <span className="mt-1 flex items-center justify-between gap-2">
        <span className="tabular text-lg font-bold">{inr(b.price)}</span>
        {b.emergency && <Tag tone="bad">{t("Emergency")}</Tag>}
      </span>
    </Link>
  );
}

const tabs = {
  Ongoing: (b: BookingRow) => isOpen(b.state) && b.state !== "negotiating",
  Requests: (b: BookingRow) => b.state === "negotiating",
  Past: (b: BookingRow) => !isOpen(b.state),
};
type TabName = keyof typeof tabs;
const empty: Record<TabName, string> = { Ongoing: "No ongoing jobs.", Requests: "No requests waiting.", Past: "Nothing finished yet." };

/** Ongoing jobs, waiting requests and past bookings, for either side. */
export function BookingList({ side }: { side: Side }) {
  const t = useT();
  const { data, error } = useLoad<BookingRow[]>("bookings", 5000);
  const [picked, setTab] = useState<TabName>();
  // Until one is picked, open the first tab that has something in it.
  const tab: TabName = picked ?? (data?.some(tabs.Ongoing) ? "Ongoing" : data?.some(tabs.Requests) ? "Requests" : "Ongoing");
  const list = data?.filter(tabs[tab]);
  return (
    <>
      <div className="flex gap-1 rounded-full border-2 border-ink bg-white p-1">
        {(Object.keys(tabs) as TabName[]).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)} className={cx("min-h-11 min-w-0 flex-auto rounded-full border-2 px-1 text-xs leading-tight font-bold [overflow-wrap:anywhere] sm:text-sm", tab === name ? "border-ink bg-brand" : "border-transparent")}>
            {t(name)}{data ? ` (${data.filter(tabs[name]).length})` : ""}
          </button>
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!list ? (
        !error && <Loading />
      ) : list.length ? (
        <ul className="space-y-2">
          {list.map((b) => (
            <li key={b.id} className="space-y-1">
              <BookingItem b={b} side={side} />
              {side === "customer" && tab === "Past" && (
                <ButtonLink href={againHref(b.workerId, b.id)} variant="line" block>
                  <RotateCcw aria-hidden className="size-4" /> {t("Book again")}
                </ButtonLink>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          <p className="font-bold">{t(empty[tab])}</p>
          <p className="text-ink-2">{t(side === "customer" ? "Find a worker to make a booking." : "Requests from customers appear here.")}</p>
        </Card>
      )}
    </>
  );
}
