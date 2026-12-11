"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AdminTitle, Table } from "@/components/admin";
import { Card, cx } from "@/components/ui";
import { inr } from "@shared/money";

const days = [
  { day: "5 Dec", gmv: 18400 }, { day: "6 Dec", gmv: 26100 }, { day: "7 Dec", gmv: 31900 },
  { day: "8 Dec", gmv: 22800 }, { day: "9 Dec", gmv: 24600 }, { day: "10 Dec", gmv: 28300 }, { day: "11 Dec", gmv: 33750 },
];
const max = 40000;

const queue = [
  { href: "/admin/kyc", label: "Identity checks waiting", n: 3 },
  { href: "/admin/disputes", label: "Open disputes", n: 2 },
  { href: "/admin/payments", label: "Payouts retrying", n: 1 },
];

export default function Dashboard() {
  const [hover, setHover] = useState(days.length - 1);
  const total = days.reduce((a, d) => a + d.gmv, 0);

  return (
    <>
      <AdminTitle title="Dashboard"><p className="text-ink-2">Sample data · 5 to 11 Dec</p></AdminTitle>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Active jobs", "18", "bg-brand"], ["Completed job value", inr(total), "bg-lavender"], ["Commission (2%)", inr(Math.round(total * 0.02)), "bg-cobalt-deep text-white"], ["Dispute rate", "1.6%", "bg-mustard"]].map(([l, v, tone]) => (
          <div key={l} className={cx("rounded-card border-2 border-ink p-5", tone)}>
            <dt className="text-sm font-bold">{l}</dt>
            <dd className="text-3xl font-extrabold tracking-[-0.024em]">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Completed job value per day</h2>
            <p aria-live="polite" className="tabular font-semibold">{days[hover].day}: {inr(days[hover].gmv)}</p>
          </div>
          <div className="mt-4 flex gap-2">
            <div aria-hidden className="tabular flex h-56 flex-col justify-between text-right text-xs text-ink-2">
              {["40k", "30k", "20k", "10k", "0"].map((t) => <span key={t} className="h-0 -translate-y-2">{t}</span>)}
            </div>
            <div className="flex-1">
              <div className="relative h-56">
                <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
                  {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-px bg-line" />)}
                </div>
                <div className="relative flex h-full items-stretch">
                  {days.map((d, i) => (
                    <button key={d.day} type="button" aria-label={`${d.day}: ${inr(d.gmv)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}
                      className="flex flex-1 items-end justify-center">
                      <span className={cx("w-6 rounded-t border-2 border-b-0 border-ink sm:w-8", i === hover ? "bg-brand" : "bg-cobalt")} style={{ height: `${(d.gmv / max) * 100}%` }} />
                    </button>
                  ))}
                </div>
              </div>
              <div aria-hidden className="mt-1 flex text-center text-xs text-ink-2">
                {days.map((d) => <span key={d.day} className="flex-1">{d.day.replace(" Dec", "")}</span>)}
              </div>
            </div>
          </div>
          <details className="mt-3">
            <summary className="text-sm font-semibold underline underline-offset-4">Show as table</summary>
            <div className="mt-2"><Table caption="Completed job value per day" head={["Day", "Value"]} numeric={[1]} rows={days.map((d) => [d.day, inr(d.gmv)])} /></div>
          </details>
        </Card>

        <Card className="self-start">
          <h2 className="text-lg font-bold">Needs your action</h2>
          <ul className="mt-2 divide-y divide-line">
            {queue.map((q) => (
              <li key={q.href}>
                <Link href={q.href} className="flex items-center gap-3 py-3 font-semibold hover:underline">
                  <span className="tabular grid size-9 place-items-center rounded-full border-2 border-ink bg-brand font-extrabold">{q.n}</span>
                  <span className="flex-1">{q.label}</span>
                  <ChevronRight aria-hidden className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <h2 className="text-lg font-bold">Live jobs</h2>
      <Table
        caption="Live jobs"
        head={["Booking", "Client", "Worker", "State", "Price"]}
        numeric={[4]}
        rows={[
          ["SL-2041", "Priya Nair", "Ramesh Kumar", "In progress", inr(800)],
          ["SL-2040", "Arjun Menon", "Joseph D'Souza", "Advance paid", inr(650)],
          ["SL-2038", "Neha Thomas", "Salma Begum", "Awaiting final payment", inr(900)],
          ["SL-2035", "Vikram Shah", "Mahesh Sharma", "Disputed", inr(2400)],
        ]}
      />
    </>
  );
}
