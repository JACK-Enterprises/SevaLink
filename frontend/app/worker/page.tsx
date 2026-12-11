"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleHelp, MapPin } from "lucide-react";
import { Logo } from "@/components/brand";
import { Reveal } from "@/components/reveal";
import { Button, ButtonLink, Card, Row, Switch, Tag, cx } from "@/components/ui";
import { inr } from "@shared/money";
import { useDemo } from "@/lib/store";

const incoming = [
  { id: 1, who: "Arjun M.", what: "Inverter not charging", km: 2.3, when: "Today, 6 pm", guide: "₹400 to ₹900" },
  { id: 2, who: "Neha T.", what: "Fit 3 new ceiling lights", km: 3.8, when: "Tomorrow, 11 am", guide: "₹500 to ₹1,100" },
];

export default function WorkerHome() {
  const demo = useDemo();
  const [passed, setPassed] = useState<number[]>([]);
  const list = incoming.filter((r) => !passed.includes(r.id));
  const open = demo.stage !== "negotiating" && demo.stage !== "completed";

  return (
    <div className="mx-auto w-full max-w-2xl flex-1">
      <div className={cx("border-b-2 border-ink p-5 lg:mt-2 lg:rounded-card lg:border-2", demo.online ? "bg-brand" : "on-dark bg-maroon text-white")}>
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <Logo href="/worker" size={28} />
          <Link href="/help?for=worker" className="flex h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 font-bold text-ink"><CircleHelp aria-hidden className="size-5" /> Help</Link>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">{demo.online ? "You are online" : "You are offline"}</h1>
            <p className="font-semibold">{demo.online ? "People nearby can find you and send work." : "Turn the switch on to get work."}</p>
          </div>
          <Switch label="Online" checked={demo.online} onChange={demo.setOnline} />
        </div>
        {demo.online && <p className="mt-3 flex items-center gap-1.5 text-sm"><MapPin aria-hidden className="size-4" /> Location updates only while this app is open.</p>}
      </div>

      <div className="space-y-4 p-4 lg:px-0 lg:pb-8">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[["Today", inr(1386), "bg-lavender"], ["Jobs", "3", "bg-white"], ["Rating", "4.8", "bg-mustard"]].map(([l, v, tone]) => (
            <Card key={l} className={cx("p-3", tone)}>
              <p className="tabular text-xl font-bold">{v}</p>
              <p className="text-sm font-medium">{l}</p>
            </Card>
          ))}
        </div>

        {open && (
          <ButtonLink href="/worker/job" variant="ink" size="lg" block>
            <span className="flex-1">Active job: Priya N.</span><span className="text-brand">Open</span>
          </ButtonLink>
        )}

        <h2 className="text-xl font-bold">Work for you</h2>
        {demo.stage === "negotiating" && (
          <Card className="bg-brand-tint">
            <div className="flex items-start justify-between gap-3"><p className="text-lg font-bold">Fan and switchboard repair</p><Tag tone="warn">Bargaining</Tag></div>
            <p className="text-ink-2">Priya N. · 0.9 km · today 4 pm</p>
            <ButtonLink href="/worker/chat" block className="mt-3">Reply in chat</ButtonLink>
          </Card>
        )}
        {!demo.online ? (
          <Card className="text-ink-2">New requests are paused while you are offline.</Card>
        ) : list.length ? (
          list.map((r) => (
            <Reveal key={r.id}><Card>
              <p className="text-lg font-bold">{r.what}</p>
              <p className="text-ink-2">{r.who} · {r.km} km · {r.when}</p>
              <Row label="Usual price nearby" value={r.guide} />
              <div className="mt-2 grid grid-cols-[1fr_2fr] gap-2">
                <Button variant="line" className="whitespace-nowrap px-3" onClick={() => setPassed([...passed, r.id])}>Not now</Button>
                <ButtonLink href="/worker/chat">Send my price</ButtonLink>
              </div>
            </Card></Reveal>
          ))
        ) : (
          <Card><p className="font-bold">You are all caught up.</p><p className="text-ink-2">Stay online; new requests appear here.</p></Card>
        )}
      </div>
    </div>
  );
}
