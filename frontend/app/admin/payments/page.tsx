"use client";

import { AdminTitle, Table } from "@/components/admin";
import { Button, Tag } from "@/components/ui";
import { inr } from "@shared/money";

const ledger = [
  ["11 Dec 14:02", "SL-2041", "Advance", 404, "Held"],
  ["11 Dec 12:48", "SL-2038", "Advance", 455, "Held"],
  ["10 Dec 18:31", "SL-2033", "Payout", 594, "Sent"],
  ["10 Dec 17:55", "SL-2033", "Final", 303, "Captured"],
  ["10 Dec 11:20", "SL-2035", "Advance", 1212, "Frozen"],
  ["8 Dec 19:04", "SL-2021", "Payout", 1188, "Retrying"],
  ["8 Dec 09:12", "SL-2019", "Refund", 606, "Sent"],
] as const;

function exportCsv() {
  const csv = ["time,booking,type,amount_inr,status", ...ledger.map((r) => r.join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "sevalink-ledger.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export default function Payments() {
  return (
    <>
      <AdminTitle title="Payment ledger"><Button variant="line" onClick={exportCsv}>Export CSV</Button></AdminTitle>
      <p className="text-ink-2">Entries are never edited; a correction is a new reversing row. Sample data.</p>
      <Table
        caption="Payment ledger"
        head={["Time", "Booking", "Type", "Status", "Amount"]}
        numeric={[4]}
        rows={ledger.map(([t, b, k, v, s]) => [
          t, b, k,
          <Tag key="s" tone={s === "Sent" || s === "Captured" ? "good" : s === "Held" ? "warn" : "bad"}>{s}</Tag>,
          inr(v),
        ])}
      />
    </>
  );
}
