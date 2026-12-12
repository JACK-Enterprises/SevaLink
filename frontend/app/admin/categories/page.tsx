"use client";

import { useState } from "react";
import { AdminTitle, Small, Waiting, useAdmin } from "@/components/admin";
import { Button, Card, ErrorNote, Field, Tag, inputClass } from "@/components/ui";
import type { Category } from "@shared/types";

const limits = [
  ["minHourly", "Lowest per hour"], ["maxHourly", "Highest per hour"], ["minDaily", "Lowest per day"],
  ["maxDaily", "Highest per day"], ["minFixed", "Lowest per job"], ["maxFixed", "Highest per job"],
] as const;

const blank: Category = { id: "", name: "", hint: "", icon: "wrench", active: true, minHourly: 100, maxHourly: 800, minDaily: 500, maxDaily: 3000, minFixed: 200, maxFixed: 20000 };

export default function Categories() {
  const admin = useAdmin<Category[]>("categories");
  const [adding, setAdding] = useState(false);
  return (
    <>
      <AdminTitle title="Services and price limits">
        <Button onClick={() => setAdding(!adding)}>{adding ? "Close" : "Add a service"}</Button>
      </AdminTitle>
      {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
      {adding && <Form value={blank} busy={admin.busy} onSave={async (c) => { if (await admin.change({ type: "category", ...c, id: "" })) setAdding(false); }} />}
      {!admin.data ? <Waiting error={admin.error} /> : (
        <ul className="space-y-2">
          {admin.data.map((c) => (
            <li key={c.id}>
              <details className="rounded-card border-2 border-ink bg-white p-4">
                <summary className="flex flex-wrap items-center gap-2 font-bold">
                  {c.name} {!c.active && <Tag tone="bad">Hidden</Tag>}
                  <span className="text-sm font-medium text-ink-2">per job ₹{c.minFixed} to ₹{c.maxFixed}</span>
                </summary>
                <div className="mt-3 space-y-2">
                  <Form value={c} busy={admin.busy} onSave={(next) => admin.change({ type: "category", ...next })} bare />
                  <Small variant="danger" disabled={admin.busy} onClick={() => { if (confirm(`Remove ${c.name}? Workers lose their prices for it.`)) admin.change({ type: "removeCategory", id: c.id }); }}>Remove service</Small>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Form({ value, busy, onSave, bare }: { value: Category; busy: boolean; onSave: (c: Category) => void; bare?: boolean }) {
  const [c, setC] = useState(value);
  const body = (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(c); }}>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Name"><input required maxLength={40} className={inputClass} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
        <Field label="Short examples"><input maxLength={40} className={inputClass} value={c.hint} onChange={(e) => setC({ ...c, hint: e.target.value })} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {limits.map(([key, label]) => (
          <Field key={key} label={`${label} (₹)`}><input type="number" required min={1} className={inputClass} value={c[key]} onChange={(e) => setC({ ...c, [key]: Number(e.target.value) })} /></Field>
        ))}
      </div>
      <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5" checked={c.active} onChange={(e) => setC({ ...c, active: e.target.checked })} /> Show to customers</label>
      <Button type="submit" variant="ink" disabled={busy}>Save</Button>
    </form>
  );
  return bare ? body : <Card>{body}</Card>;
}
