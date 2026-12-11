"use client";

import { useState } from "react";
import { AdminTitle } from "@/components/admin";
import { Button, Card, Row, Tag, cx, inputClass } from "@/components/ui";
import { inr } from "@shared/money";

const cases = [
  {
    id: "SL-2035", client: "Vikram Shah", worker: "Mahesh Sharma", price: 2400, reason: "Shelf is loose and one hinge was not fitted.",
    chat: [["Client", "The left shelf moves when I put books on it."], ["Worker", "It needs wall plugs, I told you the wall is hollow."], ["Client", "You did not mention that before the price."]],
    log: [["10 Dec, 11:02", "Worker marked arrival, 14 m from address"], ["10 Dec, 13:40", "Work marked complete"], ["10 Dec, 13:52", "Client raised a problem"]],
    money: [["Advance paid", 1212], ["Final payment", 0]] as [string, number][],
  },
  {
    id: "SL-2029", client: "Farah Khan", worker: "Irfan Pasha", price: 700, reason: "Worker says the client will not share the code.",
    chat: [["Worker", "Work is finished, please share the code."], ["Client", "One socket still does not work."]],
    log: [["8 Dec, 16:10", "Worker marked arrival, 22 m from address"], ["8 Dec, 17:05", "Work marked complete"], ["8 Dec, 17:20", "Final payment received"]],
    money: [["Advance paid", 354], ["Final payment", 353]] as [string, number][],
  },
];

export default function Disputes() {
  const [id, setId] = useState(cases[0].id);
  const [done, setDone] = useState<Record<string, string>>({});
  const [part, setPart] = useState("");
  const c = cases.find((x) => x.id === id)!;
  const held = c.money.reduce((a, m) => a + m[1], 0);
  const amount = Number(part);

  return (
    <>
      <AdminTitle title="Problems">
        <div className="flex gap-2">
          {cases.map((x) => (
            <Button key={x.id} variant={x.id === id ? "ink" : "line"} size="sm" aria-pressed={x.id === id} onClick={() => { setId(x.id); setPart(""); }}>{x.id}</Button>
          ))}
        </div>
      </AdminTitle>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold">{c.client} and {c.worker}</h2>
          <Tag tone={done[id] ? "good" : "bad"}>{done[id] ? "Resolved" : "Money on hold"}</Tag>
        </div>
        <p className="mt-1">{c.reason}</p>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <h3 className="mb-2 font-bold">Chat</h3>
          <ul className="space-y-2">
            {c.chat.map(([who, text]) => (
              <li key={text} className={cx("rounded-control border-2 border-ink p-3", who === "Client" ? "bg-white" : "bg-lavender")}>
                <b className="block text-sm">{who}</b>{text}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="mb-2 font-bold">Location and status log</h3>
          <ol className="space-y-3">
            {c.log.map(([t, e]) => (
              <li key={t}><p className="tabular text-sm text-ink-2">{t}</p><p className="font-semibold">{e}</p></li>
            ))}
          </ol>
        </Card>
        <Card>
          <h3 className="mb-2 font-bold">Payments</h3>
          <Row label="Agreed price" value={inr(c.price)} />
          {c.money.map(([l, v]) => <Row key={l} label={l} value={v ? inr(v) : "Not paid"} />)}
          <Row strong label="Held now" value={inr(held)} />
          {done[id] ? (
            <p role="status" className="mt-3 rounded-control border-2 border-ink bg-good-tint p-3 font-semibold text-good">{done[id]}</p>
          ) : (
            <div className="mt-3 space-y-2">
              <Button block variant="ink" onClick={() => setDone({ ...done, [id]: `Full refund of ${inr(held)} to the client.` })}>Refund client in full</Button>
              <Button block variant="line" onClick={() => setDone({ ...done, [id]: `${inr(held)} released to the worker, minus fee.` })}>Release to worker</Button>
              <div className="flex gap-2">
                <input aria-label="Part refund amount" inputMode="numeric" value={part} onChange={(e) => setPart(e.target.value.replace(/\D/g, ""))} placeholder="₹ part refund" className={cx(inputClass, "min-w-0")} />
                <Button disabled={!amount || amount >= held} onClick={() => setDone({ ...done, [id]: `${inr(amount)} refunded, ${inr(held - amount)} released.` })}>Split</Button>
              </div>
              <p className="text-sm text-ink-2">Every decision is written to the audit log.</p>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
