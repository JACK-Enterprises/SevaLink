"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AdminTitle, Table, Waiting, useAdmin } from "@/components/admin";
import { Card, cx } from "@/components/ui";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";

type Overview = {
  customers: number; workers: number; pending: number; verified: number; rejected: number;
  bookings: number; active: number; completed: number; cancelled: number; transactions: number;
  customerFee: number; workerFee: number; refunds: number; problems: number; suspicious: number;
  days: { day: string; value: number }[]; services: { name: string; bookings: number; value: number }[];
};

export default function Dashboard() {
  const { data: d, error } = useAdmin<Overview>("overview");
  const [hover, setHover] = useState(6);
  const { fees } = useSession();
  if (!d) return <><AdminTitle title="Dashboard" /><Waiting error={error} /></>;

  const max = Math.max(1000, ...d.days.map((x) => x.value));
  const queue = [
    { href: "/admin/workers", label: "Workers waiting for approval", n: d.pending },
    { href: "/admin/problems", label: "Open problems", n: d.problems },
    { href: "/admin/payments", label: "Refunds to process", n: d.refunds },
    { href: "/admin/activity", label: "Suspicious events this week", n: d.suspicious },
  ];
  const stats: [string, string | number, string][] = [
    ["Total platform revenue", inr(d.customerFee + d.workerFee), "bg-navy text-white"],
    [`Customer commission (${fees.customer}% now)`, inr(d.customerFee), "bg-brand"],
    [`Worker commission (${fees.worker}% now)`, inr(d.workerFee), "bg-brand"],
    ["Payment transactions", d.transactions, "bg-white"],
    ["Total customers", d.customers, "bg-sky"],
    ["Registered workers", d.workers, "bg-sky"],
    ["Pending approvals", d.pending, "bg-gold"],
    ["Verified workers", d.verified, "bg-white"],
    ["Rejected applications", d.rejected, "bg-white"],
    ["Total bookings", d.bookings, "bg-white"],
    ["Active bookings", d.active, "bg-brand"],
    ["Completed bookings", d.completed, "bg-white"],
    ["Cancelled bookings", d.cancelled, "bg-white"],
  ];

  return (
    <>
      <AdminTitle title="Dashboard"><p className="text-ink-2">Test payments only</p></AdminTitle>

      <Card>
        <h2 className="text-lg font-bold">Needs your action</h2>
        <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
          {queue.map((q) => (
            <li key={q.href}>
              <Link href={q.href} className="flex items-center gap-3 py-2 font-semibold hover:underline">
                <span className={cx("tabular grid size-9 place-items-center rounded-full border-2 border-ink font-extrabold", q.n ? "bg-brand" : "bg-white")}>{q.n}</span>
                <span className="flex-1">{q.label}</span>
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([l, v, tone]) => (
          <div key={l} className={cx("rounded-card border-2 border-ink p-4", tone)}>
            <dt className="text-sm font-bold">{l}</dt>
            <dd className="tabular text-3xl font-extrabold tracking-[-0.024em]">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Completed job value, last 7 days</h2>
            <p aria-live="polite" className="tabular font-semibold">{d.days[hover].day}: {inr(d.days[hover].value)}</p>
          </div>
          <div className="mt-4 flex h-48 items-stretch border-b-2 border-ink">
            {d.days.map((x, i) => (
              <button key={x.day} type="button" aria-label={`${x.day}: ${inr(x.value)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} className="flex flex-1 items-end justify-center">
                <span className={cx("w-6 rounded-t border-2 border-b-0 border-ink sm:w-8", i === hover ? "bg-brand" : "bg-royal")} style={{ height: `${(x.value / max) * 100}%` }} />
              </button>
            ))}
          </div>
          <div aria-hidden className="mt-1 flex text-center text-xs text-ink-2">
            {d.days.map((x) => <span key={x.day} className="flex-1">{x.day.split(" ")[0]}</span>)}
          </div>
        </Card>
        <div>
          <h2 className="mb-2 text-lg font-bold">Bookings by service</h2>
          <Table caption="Bookings by service" head={["Service", "Bookings", "Completed value"]} numeric={[1, 2]} empty="No bookings yet."
            rows={d.services.map((s) => [s.name, s.bookings, inr(s.value)])} />
        </div>
      </div>
    </>
  );
}
