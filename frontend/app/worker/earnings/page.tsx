"use client";

import Link from "next/link";
import { Page } from "@/components/shell";
import { Card, ErrorNote, Loading, Row, Tag } from "@/components/ui";
import { useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";

type Earnings = {
  total: number; commission: number; today: number;
  rows: { bookingId: string; amount: number; fee: number; status: string; work: string; when: string }[];
};

export default function EarningsPage() {
  const t = useT();
  const { fees } = useSession();
  const { data, error } = useLoad<Earnings>("worker/earnings", 15000);
  return (
    <Page title={t("Earnings")} back="/worker">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? !error && <Loading /> : (
        <>
          <Card className="bg-brand">
            <p className="text-sm font-bold">{t("Earned in total")}</p>
            <p className="tabular text-5xl font-extrabold tracking-[-0.043em]">{inr(data.total)}</p>
          </Card>
          <Card>
            <Row label={t("Today")} value={inr(data.today)} />
            <Row label={t("LabourSathi charge taken ({p}%)", { p: fees.worker })} value={inr(data.commission)} />
          </Card>

          <section aria-labelledby="payouts" className="!mt-8 border-t-2 border-ink pt-5">
            <h2 id="payouts" className="text-xl font-bold">{t("Payouts")}</h2>
            <p className="mb-3 text-sm text-ink-2">
              {t("Money for finished jobs, sent to your UPI ID or bank.")}{" "}
              <Link href="/worker/profile" className="font-bold underline">{t("Change where it goes")}</Link>
            </p>
            {data.rows.length ? (
              <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
                {data.rows.map((r) => (
                  <li key={r.bookingId} className="flex justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-bold">{t(r.work)}</p>
                      <p className="text-sm text-ink-2">{r.bookingId} · {r.when}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular font-bold">{inr(r.amount)}</p>
                      <Tag tone={r.status === "queued" ? "warn" : "good"}>{t(r.status === "queued" ? "Payout queued" : "Paid")}</Tag>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Card><p className="font-bold">{t("No earnings yet.")}</p><p className="text-ink-2">{t("Finished jobs appear here.")}</p></Card>
            )}
          </section>
          <p className="text-sm text-ink-2">{t("Test payments: no money is transferred to a bank yet.")}</p>
        </>
      )}
    </Page>
  );
}
