"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Phone, SendHorizontal, TriangleAlert } from "lucide-react";
import { useDemo, type ChatItem, type Side } from "@/lib/store";
import { inr, split } from "@shared/money";
import { categories } from "@/lib/data";
import { LEAK } from "@shared/job-types";
import { NextStep } from "./next-step";
import { Avatar, Button, ButtonLink, Row, Tag, cx, inputClass } from "./ui";

const range = categories.find((c) => c.id === "electrician")!;

export function Chat({ me, peer, back }: { me: Side; peer: string; back: React.ReactNode }) {
  const demo = useDemo();
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [offering, setOffering] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [calling, setCalling] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [demo.chat.length, demo.stage]);

  const value = Number(amount);
  const valid = value >= 100 && value <= 100000;
  const locked = demo.stage !== "negotiating";

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (LEAK.test(text)) return setBlocked(true);
    demo.say(me, text.trim());
    setText("");
    setBlocked(false);
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4.25rem)] w-full max-w-2xl flex-col bg-white lg:h-[calc(100dvh-5.5rem)] lg:border-x-2 lg:border-ink">
      <header className="flex items-center gap-3 border-b-2 border-ink p-3">
        {back}
        <Avatar name={peer} size={40} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg leading-tight font-bold">{peer}</h1>
          <p className="truncate text-sm text-ink-2">Fan and switchboard repair · today 4 pm</p>
        </div>
        <button type="button" onClick={() => setCalling((v) => !v)} aria-label="Call through SevaLink" aria-expanded={calling} className="grid size-11 place-items-center rounded-full border-2 border-ink hover:bg-brand-tint">
          <Phone aria-hidden className="size-5" />
        </button>
      </header>
      {calling && <p role="status" className="bg-ground px-4 py-2 text-sm">Calls go through a masked SevaLink number. Neither side sees the other&rsquo;s phone. Calling is not connected in this demo.</p>}

      <NextStep side={me} stage={demo.stage} compact />

      <ol aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-ground p-4">
        {demo.chat.map((m, i) => (
          <li key={i} className={cx("flex", m.from === me ? "justify-end" : "justify-start")}>
            {m.kind === "text" ? (
              <p className={cx("max-w-[80%] rounded-control border-2 border-ink px-4 py-2", m.from === me ? "bg-cobalt-deep text-white" : "bg-white")}>
                {m.text}
                <span className="tabular ml-2 text-xs opacity-75">{m.at}</span>
              </p>
            ) : (
              <Offer m={m} me={me} peer={peer} />
            )}
          </li>
        ))}
        <div ref={end} />
      </ol>

      {locked ? (
        <div className="space-y-2 border-t-2 border-ink p-3">
          <p className="flex items-center gap-2 font-semibold">
            <Lock aria-hidden className="size-4" /> Price agreed: {inr(demo.price ?? 0)}. It cannot change now.
          </p>
          <ButtonLink href={me === "client" ? "/client/booking" : "/worker/job"} size="lg" block>
            {me === "client" ? "Continue to booking" : "Open the job"}
          </ButtonLink>
        </div>
      ) : (
        <div className="border-t-2 border-ink p-3">
          {blocked && (
            <p role="alert" className="mb-2 flex gap-2 rounded-control bg-bad-tint p-3 text-sm font-semibold text-bad">
              <TriangleAlert aria-hidden className="size-4 shrink-0" />
              Not sent. Phone numbers and paying outside the app are not allowed. Your money would not be protected.
            </p>
          )}
          {offering ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                demo.offer(me, value);
                setAmount("");
                setOffering(false);
              }}
              className="space-y-2"
            >
              <label htmlFor="amount" className="block font-semibold">Your price for the whole job</label>
              <div className="flex gap-2">
                <input id="amount" autoFocus inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="₹" className={cx(inputClass, "tabular text-xl font-bold")} />
                <Button type="submit" size="lg" disabled={!valid}>Send offer</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[700, 750, 800].map((n) => (
                  <Button key={n} variant="line" size="sm" onClick={() => setAmount(String(n))}>{inr(n)}</Button>
                ))}
                <button type="button" onClick={() => setOffering(false)} className="ml-auto min-h-9 px-2 text-sm font-semibold underline underline-offset-4">Cancel</button>
              </div>
              <p className="text-sm text-ink-2">Usual range nearby: {inr(range.min)} to {inr(range.max)}. Offers expire in 24 hours.</p>
              {valid && (
                <p className="tabular text-sm">
                  {me === "client" ? `You pay ${inr(split(value).clientTotal)} in all (includes 1% fee).` : `You receive ${inr(split(value).payout)} after the 1% fee.`}
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={send} className="flex gap-2">
              <Button className="shrink-0 whitespace-nowrap" onClick={() => setOffering(true)}>₹ Offer</Button>
              <input aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" className={cx(inputClass, "min-w-0")} />
              <Button type="submit" variant="ink" aria-label="Send message" disabled={!text.trim()}>
                <SendHorizontal aria-hidden className="size-5" />
              </Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function Offer({ m, me, peer }: { m: Extract<ChatItem, { kind: "offer" }>; me: Side; peer: string }) {
  const demo = useDemo();
  const mine = m.from === me;
  const s = split(m.amount);
  const who = mine ? "You" : peer.split(" ")[0];
  const open = m.status === "open";
  return (
    <div className={cx("w-[85%] max-w-sm rounded-card border-2 border-ink p-4", open ? "bg-brand-tint" : "bg-white")}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-ink-2">{who} offered · {m.at}</span>
        {m.status === "accepted" && <Tag tone="good">Accepted</Tag>}
        {m.status === "rejected" && <Tag tone="bad">Declined</Tag>}
        {m.status === "countered" && <Tag>Old price</Tag>}
        {open && <Tag tone="warn">{mine ? "Waiting for reply" : "Reply now"}</Tag>}
      </div>
      <p className={cx("tabular text-3xl font-extrabold", !open && m.status !== "accepted" && "text-ink-2 line-through decoration-2")}>{inr(m.amount)}</p>
      {open && (
        <>
          <div className="mt-1 border-t border-line pt-1 text-sm">
            {me === "client" ? (
              <>
                <Row label="Pay now (half + 1% charge)" value={inr(s.advance)} />
                <Row label="Pay after work" value={inr(s.final)} />
              </>
            ) : (
              <Row label="You receive (after 1% fee)" value={inr(s.payout)} />
            )}
          </div>
          {!mine && demo.stage === "negotiating" && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button variant="line" className="whitespace-nowrap !px-2" onClick={() => demo.answer(false)}>Decline</Button>
              <Button className="whitespace-nowrap !px-2" onClick={() => demo.answer(true)}>Accept {inr(m.amount)}</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
