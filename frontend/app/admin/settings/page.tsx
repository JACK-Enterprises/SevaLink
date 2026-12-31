"use client";

import { useState } from "react";
import { Account } from "@/components/account";
import { AdminTitle, Waiting, useAdmin } from "@/components/admin";
import { Button, Card, ErrorNote, Field, inputClass } from "@/components/ui";

type Values = { cancel_fee_percent: number; free_cancel_minutes: number; no_show_minutes: number; customer_fee_percent: number; worker_fee_percent: number; cash_allowed: number };

export default function Settings() {
  const admin = useAdmin<Values>("settings");
  return (
    <>
      <AdminTitle title="Settings" />
      <div className="max-w-xl space-y-4">
        {!admin.data ? <Waiting error={admin.error} /> : <Rules value={admin.data} busy={admin.busy} onSave={(v) => admin.change({ type: "settings", ...v })} />}
        {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
        <h2 className="pt-4 text-2xl font-extrabold">Your profile</h2>
        <Account />
      </div>
    </>
  );
}

function Rules({ value, busy, onSave }: { value: Values; busy: boolean; onSave: (v: Values) => Promise<boolean> }) {
  const [v, setV] = useState(value);
  const [saved, setSaved] = useState(false);
  const field = (key: keyof Values, label: string, hint: string, max: number, min = 0) => (
    <Field label={label} hint={hint}>
      <input type="number" required min={min} max={max} className={inputClass} value={v[key]} onChange={(e) => { setSaved(false); setV({ ...v, [key]: Number(e.target.value) }); }} />
    </Field>
  );
  return (
    <Card>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await onSave(v)) setSaved(true); }}>
        <h2 className="text-lg font-bold">Commission and payments</h2>
        {field("customer_fee_percent", "Customer charge (% of price)", "Added to what the customer pays. New bookings only.", 10)}
        {field("worker_fee_percent", "Worker charge (% of price)", "Taken from the worker's payout. New bookings only.", 10)}
        <label className="flex items-start gap-3 font-semibold">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={v.cash_allowed === 1} onChange={(e) => { setSaved(false); setV({ ...v, cash_allowed: e.target.checked ? 1 : 0 }); }} />
          Let customers pay the second half in cash
        </label>
        <h2 className="border-t border-line pt-3 text-lg font-bold">Cancellation and refund rules</h2>
        {field("free_cancel_minutes", "Free cancellation time (minutes)", "After paying, the customer can cancel for free for this long.", 1440)}
        {field("cancel_fee_percent", "Cancellation fee (% of price)", "Kept from the refund after the free time.", 50)}
        {field("no_show_minutes", "Late worker time (minutes)", "After this long past the booked time, the customer can ask for a refund.", 1440, 5)}
        <Button type="submit" disabled={busy}>{saved ? "Saved" : "Save settings"}</Button>
      </form>
    </Card>
  );
}
