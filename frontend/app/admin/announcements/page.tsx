"use client";

import { useState } from "react";
import { AdminTitle, Small, Waiting, useAdmin } from "@/components/admin";
import { Button, Card, ErrorNote, Field, Tag, inputClass } from "@/components/ui";
import type { Announcement } from "@shared/types";

const who: Record<string, string> = { all: "Everyone", customer: "Customers", worker: "Workers" };

export default function Announcements() {
  const admin = useAdmin<Announcement[]>("announcements");
  const [form, setForm] = useState({ title: "", body: "", audience: "all" });
  return (
    <>
      <AdminTitle title="Announcements and offers" />
      <Card>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await admin.change({ type: "announce", ...form })) setForm({ title: "", body: "", audience: "all" }); }}>
          <Field label="Title"><input required maxLength={80} className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Message (optional)"><input maxLength={300} className={inputClass} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <Field label="Who sees it">
            <select className={inputClass} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              {Object.entries(who).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Button type="submit" disabled={admin.busy}>Publish</Button>
        </form>
      </Card>
      {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
      {!admin.data ? <Waiting error={admin.error} /> : (
        <ul className="space-y-2">
          {admin.data.map((a) => (
            <li key={a.id}>
              <Card className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{a.title}</p>
                  {a.body && <p className="text-ink-2">{a.body}</p>}
                </div>
                <Tag tone={a.active ? "good" : "neutral"}>{a.active ? who[a.audience] : "Hidden"}</Tag>
                <Small disabled={admin.busy} onClick={() => admin.change({ type: "announcement", id: a.id, active: !a.active })}>{a.active ? "Hide" : "Show"}</Small>
                <Small variant="danger" disabled={admin.busy} onClick={() => admin.change({ type: "announcement", id: a.id, remove: true })}>Delete</Small>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
