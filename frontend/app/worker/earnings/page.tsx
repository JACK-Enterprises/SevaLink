"use client";

import { Page } from "@/components/shell";
import { Card, ErrorNote, Loading, Row, Tag } from "@/components/ui";
import { useLoad } from "@/lib/api";
import { inr } from "@shared/money";

type Earnings = {
  total: number; commission: number; today: number;
  rows: { bookingId: string; amount: number; fee: number; status: string; work: string; when: string }[];
};

export default function EarningsPage() {
  const { data, error } = useLoad<Earnings>("worker/earnings", 15000);
  return (
    <Page title="Earnings" back="/worker">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? !error && <Loading /> : (
        <>
          <Card className="bg-brand">
            <p className="text-sm font-bold">Earned in total</p>
            <p className="tabular text-5xl font-extrabold tracking-[-0.043em]">{inr(data.total)}</p>
          </Card>
          <Card>
            <Row label="Today" value={inr(data.today)} />
            <Row label="LabourSathi charge taken (1%)" value={inr(data.commission)} />
          </Card>
          {data.rows.length ? (
            <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
              {data.rows.map((r) => (
                <li key={r.bookingId} className="flex justify-between gap-3 py-3">
                  <div>
                    <p className="font-bold">{r.work}</p>
                    <p className="text-sm text-ink-2">{r.bookingId} · {r.when}</p>
                  </div>
                  <div className="text-right">
                    <p className="tabular font-bold">{inr(r.amount)}</p>
                    <Tag tone={r.status === "queued" ? "warn" : "good"}>{r.status === "queued" ? "Payout queued" : "Paid"}</Tag>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Card><p className="font-bold">No earnings yet.</p><p className="text-ink-2">Finished jobs appear here.</p></Card>
          )}
          <p className="text-sm text-ink-2">Test payments: no money is transferred to a bank yet.</p>
        </>
      )}
    </Page>
  );
}
