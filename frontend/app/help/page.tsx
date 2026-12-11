"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HandCoins, Hammer, IndianRupee, KeyRound, MapPin, MessagesSquare, Power, Search, Star } from "lucide-react";
import { Logo } from "@/components/brand";
import { Listen } from "@/components/listen";
import { Reveal } from "@/components/reveal";
import { ButtonLink, cx } from "@/components/ui";

export default function Help() {
  return (
    <Suspense>
      <Guide />
    </Suspense>
  );
}

const guides = {
  client: {
    tab: "I need help at home",
    start: ["/client", "Find a worker"],
    steps: [
      { icon: Search, title: "Choose what is broken", text: "Tap a picture: electrician, plumber, maid and more." },
      { icon: MessagesSquare, title: "Talk about the price", text: "Chat with the worker. Say yes to their price, or ask for your own." },
      { icon: IndianRupee, title: "Pay half", text: "Your money is kept safe. The worker does not get it yet." },
      { icon: Hammer, title: "The worker does the job", text: "Look at the work. If it is good, pay the other half." },
      { icon: KeyRound, title: "Tell the worker your code", text: "You get 6 numbers. Say them only when you are happy. Then the worker is paid." },
      { icon: Star, title: "Give stars", text: "5 stars means very good. It helps other people choose." },
    ],
  },
  worker: {
    tab: "I want work",
    start: ["/worker", "Open the worker app"],
    steps: [
      { icon: Power, title: "Switch yourself on", text: "Turn on the big switch when you are ready to work." },
      { icon: MessagesSquare, title: "Agree on a price", text: "A person near you sends a job. Chat and agree on the money." },
      { icon: IndianRupee, title: "Wait for the first half", text: "Leave home only after the app says the first half is paid." },
      { icon: MapPin, title: "Go and do the work", text: "Tap I have arrived. Finish the job. Tap Work complete." },
      { icon: KeyRound, title: "Ask for the code", text: "The person pays the rest and tells you 6 numbers. Type them in the app." },
      { icon: HandCoins, title: "Get your money", text: "It goes to your bank or UPI. SevaLink keeps only 1 rupee of every 100." },
    ],
  },
} as const;

const looks = ["bg-brand", "bg-lavender", "bg-mustard", "bg-white", "bg-cobalt-deep text-white", "bg-forest text-white"];

const questions = [
  ["What is the 6-number code?", "It is your proof that the job is done. The worker gets paid only after typing it. Never share it before the work is finished."],
  ["The work is bad. What do I do?", "Do not give the code. Tap Something is wrong on your job screen. Your money stays on hold while support checks."],
  ["Can I pay the worker in cash?", "Please do not. If you pay outside the app, SevaLink cannot protect your money."],
  ["Will the worker see my phone number?", "No. Chat and calls go through SevaLink."],
  ["I feel unsafe.", "Call 112 for police help. On your job screen, the SOS button tells your emergency contact where you are."],
];

const words = [
  ["Offer", "The price one person asks for."],
  ["First half, second half", "You pay in two parts: one before the work, one after."],
  ["Kept safe", "A licensed payment company holds the money until the job is done."],
  ["ID check", "We look at a government ID and a photo, so everyone is a real person."],
];

function Guide() {
  const [who, setWho] = useState<"client" | "worker">(useSearchParams().get("for") === "worker" ? "worker" : "client");
  const g = guides[who];

  return (
    <div className="mx-auto max-w-2xl overflow-x-clip px-4 pt-4 pb-16">
      <div className="scroll-progress" aria-hidden />
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <ButtonLink href={g.start[0]} variant="line" size="sm">Close help</ButtonLink>
      </header>

      <h1 className="mt-8 text-[2.75rem] leading-none font-extrabold tracking-[-0.043em] sm:text-6xl">How SevaLink works</h1>
      <p className="mt-3 text-lg">Short and simple. Tap Listen to hear it.</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        {(["client", "worker"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={cx("min-h-14 rounded-full border-2 border-ink px-3 font-extrabold", who === k ? "bg-ink text-white" : "bg-white")}>
            {guides[k].tab}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Listen text={g.steps.map((s, i) => `Step ${i + 1}. ${s.title}. ${s.text}`).join(" ")} />
      </div>

      <ol className="mt-6 space-y-4">
        {g.steps.map((s, i) => (
          <li key={who + s.title}>
            <Reveal from={i % 2 ? "right" : "left"}>
              <div className={cx("flex gap-4 rounded-card border-2 border-ink p-5", looks[i])}>
                <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-2xl font-extrabold text-ink">{i + 1}</span>
                <div>
                  <h2 className="flex items-center gap-2 text-2xl leading-tight font-extrabold">{s.title}</h2>
                  <p className="mt-1 text-lg">{s.text}</p>
                  <s.icon aria-hidden className="mt-3 size-10" />
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal>
        <h2 className="mt-12 mb-3 text-3xl font-extrabold">Common questions</h2>
        <div className="space-y-2">
          {questions.map(([q, a]) => (
            <details key={q} className="rounded-control border-2 border-ink bg-white p-4 open:bg-brand-tint">
              <summary className="text-lg font-bold">{q}</summary>
              <p className="mt-2">{a}</p>
              <Listen text={`${q} ${a}`} className="mt-3" />
            </details>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <h2 className="mt-12 mb-3 text-3xl font-extrabold">Words we use</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {words.map(([w, m]) => (
            <div key={w} className="rounded-control border-2 border-ink bg-white p-4">
              <dt className="font-extrabold">{w}</dt>
              <dd>{m}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      <ButtonLink href={g.start[0]} size="lg" block className="mt-10">{g.start[1]}</ButtonLink>
    </div>
  );
}
