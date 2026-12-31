"use client";

import { AdminTitle, CsvButton, Small, Table, Waiting, useAdmin } from "@/components/admin";
import { ErrorNote, Tag } from "@/components/ui";
import { inr } from "@shared/money";

type Row = { id: number; booking: string; kind: string; amount: number; feeCustomer: number; feeWorker: number; method: string; status: string; reference: string; when: string };

const kinds: Record<string, string> = { advance: "First half", final: "Second half", payout: "Worker payout", refund: "Refund" };

export default function Payments() {
  const admin = useAdmin<Row[]>("payments");
  return (
    <>
      <AdminTitle title="Payments and refunds">
        <p className="text-ink-2">Test payments only</p>
        <CsvButton name="payments" head={["Booking", "Date", "Type", "Method", "Amount", "Customer commission", "Worker commission", "Status", "Reference"]}
          rows={(admin.data ?? []).map((p) => [p.booking, p.when, kinds[p.kind] ?? p.kind, p.method, p.amount, p.feeCustomer, p.feeWorker, p.status, p.reference])} />
      </AdminTitle>
      {!admin.data ? <Waiting error={admin.error} /> : (
        <>
          {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
          <Table caption="Payment transactions" head={["Booking", "Date", "Type", "Method", "Amount", "Customer fee", "Worker fee", "Status"]} numeric={[4, 5, 6]} empty="No payments yet."
            rows={admin.data.map((p) => [
              <span key="b"><b>{p.booking}</b><span className="block text-xs text-ink-2">{p.reference}</span></span>,
              p.when, kinds[p.kind], p.method || "-", inr(p.amount),
              p.kind === "payout" ? inr(p.feeCustomer) : "-", p.kind === "payout" ? inr(p.feeWorker) : "-",
              p.kind === "refund" && p.status === "processing" ? (
                <Small key="s" variant="brand" disabled={admin.busy} onClick={() => admin.change({ type: "refundDone", paymentId: p.id })}>Mark processed</Small>
              ) : (
                <Tag key="s" tone={p.status === "queued" ? "warn" : "good"}>{p.status === "cash" ? "paid in cash" : p.status}</Tag>
              ),
            ])} />
        </>
      )}
    </>
  );
}
