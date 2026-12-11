"use client";

import { useState } from "react";
import { AdminTitle, Table } from "@/components/admin";
import { Button, Card, Field, Switch, cx, inputClass } from "@/components/ui";
import { categories } from "@/lib/data";

const roles = ["KYC reviewer", "Support agent", "Finance admin"];

export default function AdminSettings() {
  const [off, setOff] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(roles[0]);
  const [invites, setInvites] = useState<[string, string][]>([]);

  return (
    <>
      <AdminTitle title="Settings"><p className="text-ink-2">Super admin only</p></AdminTitle>

      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setSaved(true); }} onChange={() => setSaved(false)}>
        <h2 className="text-xl font-bold">Categories and recommended prices</h2>
        <Table
          caption="Categories"
          head={["Category", "Lowest (₹)", "Highest (₹)", "Shown to clients"]}
          rows={categories.map((c) => [
            <b key="n">{c.name}</b>,
            <input key="a" aria-label={`${c.name} lowest price`} type="number" defaultValue={c.min} className={cx(inputClass, "h-10 w-20 sm:w-28")} />,
            <input key="b" aria-label={`${c.name} highest price`} type="number" defaultValue={c.max} className={cx(inputClass, "h-10 w-20 sm:w-28")} />,
            <Switch key="s" label={`Show ${c.name}`} checked={!off.includes(c.id)} onChange={(v) => { setSaved(false); setOff(v ? off.filter((x) => x !== c.id) : [...off, c.id]); }} />,
          ])}
        />
        <Card className="grid gap-3 sm:grid-cols-3">
          <Field label="Client fee (%)"><input type="number" step="0.5" min="0" defaultValue={1} className={inputClass} /></Field>
          <Field label="Worker fee (%)"><input type="number" step="0.5" min="0" defaultValue={1} className={inputClass} /></Field>
          <Field label="Minimum fee per job (₹)" hint="Gateway charges can exceed 2%."><input type="number" min="0" defaultValue={0} className={inputClass} /></Field>
        </Card>
        <div className="flex items-center gap-3">
          <Button type="submit">Save changes</Button>
          {saved && <p role="status" className="font-semibold text-good">Saved and logged.</p>}
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Invite an admin</h2>
        <Card>
          <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setInvites([...invites, [email, role]]); setEmail(""); }}>
            <div className="min-w-60 flex-1"><Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></Field></div>
            <Field label="Role"><select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>{roles.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <Button type="submit" variant="ink" className="h-12">Send invite</Button>
          </form>
          <p className="mt-2 text-sm text-ink-2">Single-use link, expires in 48 hours. Two-factor setup is required before first access.</p>
          {invites.length > 0 && (
            <ul role="status" className="mt-3 divide-y divide-line border-t border-line">
              {invites.map(([e, r], i) => <li key={i} className="py-2"><b>{e}</b> · {r} · invite pending</li>)}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
