"use client";

import { useState } from "react";
import { AdminTitle, Small, Waiting, useAdmin } from "@/components/admin";
import { Photos } from "@/components/photos";
import { Card, ErrorNote, Field, Row, Tag, cx, inputClass } from "@/components/ui";
import { inr } from "@shared/money";

type Problem = {
  id: number; kind: "dispute" | "complaint"; reason: string; status: string; resolution: string; booking: string | null; by: string; byRole: string;
  when: string; price: number | null; customer: string; worker: string; paid: number; photos: string[];
  chat: { from: string; text: string; amount: number | null }[];
};

export default function Problems() {
  const admin = useAdmin<Problem[]>("complaints");
  return (
    <>
      <AdminTitle title="Problems and complaints" />
      {!admin.data ? <Waiting error={admin.error} /> : (
        <>
          {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
          {admin.data.length ? admin.data.map((p) => <One key={p.id} p={p} busy={admin.busy} change={admin.change} />) : <Card className="font-semibold">No problems reported.</Card>}
        </>
      )}
    </>
  );
}

function One({ p, busy, change }: { p: Problem; busy: boolean; change: (body: object) => Promise<boolean> }) {
  const [percent, setPercent] = useState(50);
  const [resolution, setResolution] = useState("");
  const open = p.status === "open";
  return (
    <Card className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{p.booking ?? "General"} · {p.kind === "dispute" ? "Money on hold" : "Complaint"}</h2>
        <Tag tone={open ? "warn" : "good"}>{open ? "Open" : "Closed"}</Tag>
      </div>
      <p className="text-sm text-ink-2">By {p.by} ({p.byRole}) on {p.when}</p>
      <p className="font-semibold">{p.reason}</p>
      {p.booking && (
        <div className="max-w-md">
          <Row label="Customer" value={p.customer} />
          <Row label="Worker" value={p.worker} />
          <Row label="Agreed price" value={p.price ? inr(p.price) : "-"} />
          <Row label="Paid so far" value={inr(p.paid)} />
        </div>
      )}
      {p.photos?.length > 0 && <div className="max-w-md"><Photos photos={p.photos.map((id) => ({ id }))} /></div>}
      {p.chat?.length > 0 && (
        <details>
          <summary className="font-semibold underline underline-offset-4">Read the chat</summary>
          <ul className="mt-2 space-y-1 rounded-control bg-ground p-3 text-sm">
            {p.chat.map((m, i) => <li key={i}><b>{m.from === "customer" ? p.customer : p.worker}:</b> {m.amount != null ? `offered ${inr(m.amount)}` : m.text}</li>)}
          </ul>
        </details>
      )}
      {open ? (
        <div className="space-y-2 border-t border-line pt-3">
          {p.kind === "dispute" && (
            <Field label={`Refund to customer: ${percent}% (${inr(Math.round((p.paid * percent) / 100))})`}>
              <input type="range" min={0} max={100} step={5} value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="w-full max-w-md" />
            </Field>
          )}
          <Field label="What you decided (both people see this)">
            <textarea rows={2} maxLength={500} value={resolution} onChange={(e) => setResolution(e.target.value)} className={cx(inputClass, "h-auto py-2")} />
          </Field>
          <Small variant="brand" disabled={busy || !resolution.trim()} onClick={() => change({ type: "resolve", complaintId: p.id, refundPercent: percent, resolution })}>Close this</Small>
        </div>
      ) : (
        <p className="border-t border-line pt-2">Decision: {p.resolution}</p>
      )}
    </Card>
  );
}
