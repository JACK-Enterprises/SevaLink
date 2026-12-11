"use client";

import { useState } from "react";
import { FileText, ScanFace } from "lucide-react";
import { AdminTitle } from "@/components/admin";
import { Avatar, Button, Card, Row, Tag, cx, inputClass } from "@/components/ui";

const people = [
  { id: "a", name: "Suresh Babu", work: "Plumber", match: 96, last4: "4821", bank: "Name matches", police: "Not requested" },
  { id: "b", name: "Kavitha R", work: "Maid", match: 91, last4: "0937", bank: "Name matches", police: "Passed" },
  { id: "c", name: "Imran Shaikh", work: "Electrician, AC repair", match: 62, last4: "7710", bank: "Name differs", police: "Not requested" },
];

export default function Kyc() {
  const [done, setDone] = useState<Record<string, "Approved" | "Rejected">>({});
  const [id, setId] = useState("a");
  const [reason, setReason] = useState("");
  const p = people.find((x) => x.id === id)!;
  const waiting = people.filter((x) => !done[x.id]).length;

  const decide = (d: "Approved" | "Rejected") => {
    setDone({ ...done, [id]: d });
    setReason("");
    const next = people.find((x) => x.id !== id && !done[x.id]);
    if (next) setId(next.id);
  };

  return (
    <>
      <AdminTitle title="ID checks"><p role="status" className="font-semibold">{waiting ? `${waiting} waiting` : "Queue is clear"}</p></AdminTitle>
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <ul className="space-y-2">
          {people.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={x.id === id} onClick={() => { setId(x.id); setReason(""); }} className={cx("flex w-full items-center gap-3 rounded-card border-2 border-ink p-3 text-left", x.id === id ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
                <Avatar name={x.name} size={40} />
                <span className="flex-1"><b>{x.name}</b><span className="block text-sm text-ink-2">{x.work}</span></span>
                {done[x.id] && <Tag tone={done[x.id] === "Approved" ? "good" : "bad"}>{done[x.id]}</Tag>}
              </button>
            </li>
          ))}
        </ul>
        <Card className="space-y-4">
          <h2 className="text-2xl font-bold">{p.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[[FileText, "ID document"], [ScanFace, "Live selfie"]].map(([Icon, label]) => {
              const I = Icon as typeof FileText;
              return (
                <div key={label as string} className="grid h-40 place-items-center rounded-control border-2 border-ink bg-ground text-center">
                  <span><I aria-hidden className="mx-auto size-8" />{label as string}<br /><span className="text-sm">Opens through a signed, expiring link</span></span>
                </div>
              );
            })}
          </div>
          <div>
            <Row label="Face match score" value={<Tag tone={p.match >= 80 ? "good" : "bad"}>{p.match}%</Tag>} />
            <Row label="ID number" value={`•••• •••• ${p.last4}`} />
            <Row label="Bank account" value={<Tag tone={p.bank === "Name matches" ? "good" : "bad"}>{p.bank}</Tag>} />
            <Row label="Police check" value={p.police} />
          </div>
          {done[id] ? (
            <p role="status" className="font-bold">{done[id]}. Logged in the audit trail and the worker is notified.</p>
          ) : (
            <>
              <input aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (required to reject)" className={inputClass} />
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button onClick={() => decide("Approved")}>Approve profile</Button>
                <Button variant="danger" disabled={!reason.trim()} onClick={() => decide("Rejected")}>Reject</Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
