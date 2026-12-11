"use client";

import Link from "next/link";
import { useState } from "react";
import { Page } from "@/components/shell";
import { Card, Tag, cx } from "@/components/ui";
import { inr } from "@shared/money";
import { useDemo, type Stage } from "@/lib/store";

export const stageLabel: Record<Stage, string> = {
  negotiating: "Talking about price",
  locked: "Price agreed",
  advance: "First half paid",
  arrived: "Work going on",
  workdone: "Pay second half",
  finalpaid: "Give your code",
  completed: "Done",
  disputed: "Problem reported",
};

const past = [
  { who: "Salma Begum", what: "Deep cleaning, 2 BHK", date: "28 Nov", price: 900, status: "Completed" },
  { who: "Joseph D'Souza", what: "Bathroom tap replacement", date: "9 Nov", price: 450, status: "Completed" },
  { who: "Mahesh Sharma", what: "Wardrobe hinge repair", date: "21 Oct", price: 600, status: "Refunded" },
];

export default function Bookings() {
  const demo = useDemo();
  const [tab, setTab] = useState<"Active" | "Past">("Active");
  const active = demo.stage !== "completed";

  return (
    <Page title="My jobs" back="/client">
      <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-ink bg-white p-1">
        {(["Active", "Past"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cx("h-10 rounded-full border-2 font-bold", tab === t ? "border-ink bg-brand" : "border-transparent")}>{t}</button>
        ))}
      </div>

      {tab === "Active" ? (
        active ? (
          <Link href={demo.stage === "negotiating" ? "/client/chat" : "/client/booking"} className="block rounded-card border-2 border-ink bg-white p-5 hover:bg-brand-tint">
            <div className="flex items-start justify-between gap-3">
              <p className="font-bold">Fan and switchboard repair</p>
              <Tag tone={demo.stage === "disputed" ? "bad" : "warn"}>{stageLabel[demo.stage]}</Tag>
            </div>
            <p className="text-ink-2">Ramesh Kumar · today 4 pm</p>
            <p className="tabular mt-1 text-lg font-bold">{demo.price ? inr(demo.price) : "Price not agreed yet"}</p>
          </Link>
        ) : (
          <Card><p className="font-bold">No active jobs.</p><p className="text-ink-2">Your next booking will show here.</p></Card>
        )
      ) : (
        <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
          {past.map((p) => (
            <li key={p.what} className="flex justify-between gap-3 py-3">
              <div>
                <p className="font-bold">{p.what}</p>
                <p className="text-sm text-ink-2">{p.who} · {p.date}</p>
              </div>
              <div className="text-right">
                <p className="tabular font-bold">{inr(p.price)}</p>
                <Tag tone={p.status === "Completed" ? "good" : "neutral"}>{p.status}</Tag>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
