"use client";

import { Page } from "@/components/shell";
import { Card, Row, Tag } from "@/components/ui";
import { inr } from "@shared/money";
import { useDemo } from "@/lib/store";

const history = [
  { what: "Switchboard replacement", date: "10 Dec", price: 600, status: "Paid" },
  { what: "AC gas refill", date: "10 Dec", price: 800, status: "Paid" },
  { what: "Fan installation", date: "9 Dec", price: 350, status: "Paid" },
  { what: "House wiring check", date: "8 Dec", price: 1200, status: "Retrying" },
];

export default function Earnings() {
  const demo = useDemo();
  const rows = demo.stage === "completed"
    ? [{ what: "Fan and switchboard repair", date: "Today", price: demo.price ?? 800, status: "Queued" }, ...history]
    : history;
  const pay = (p: number) => p - Math.round(p * 0.01);
  const total = rows.reduce((n, r) => n + pay(r.price), 0);

  return (
    <Page title="Earnings" back="/worker">
      <Card className="bg-forest text-white">
        <p className="font-medium">This week, after fees</p>
        <p className="tabular text-5xl font-extrabold text-brand">{inr(total)}</p>
        <p className="mt-1">{rows.length} jobs · paid to UPI ••••@bank</p>
      </Card>
      <Card>
        <Row label="Job value" value={inr(rows.reduce((n, r) => n + r.price, 0))} />
        <Row label="SevaLink fee (1%)" value={`− ${inr(rows.reduce((n, r) => n + r.price - pay(r.price), 0))}`} />
        <Row strong label="Your earnings" value={inr(total)} />
      </Card>
      <h2 className="text-xl font-bold">Payouts</h2>
      <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
        {rows.map((r) => (
          <li key={r.what} className="flex justify-between gap-3 py-3">
            <div><p className="font-bold">{r.what}</p><p className="text-sm text-ink-2">{r.date}</p></div>
            <div className="text-right">
              <p className="tabular font-bold">{inr(pay(r.price))}</p>
              <Tag tone={r.status === "Paid" ? "good" : r.status === "Retrying" ? "bad" : "warn"}>{r.status === "Retrying" ? "Trying again" : r.status === "Queued" ? "On the way" : r.status}</Tag>
            </div>
          </li>
        ))}
      </ul>
      {rows.some((r) => r.status === "Retrying") && <p className="text-sm text-ink-2">If a payment says Trying again, your money is safe. Check that your bank details are right.</p>}
    </Page>
  );
}
