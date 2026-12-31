"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HandCoins, Hammer, IndianRupee, KeyRound, MapPin, MessagesSquare, Power, Search, Star } from "lucide-react";
import { Logo } from "@/components/brand";
import { Listen } from "@/components/listen";
import { Reveal } from "@/components/reveal";
import { ButtonLink, cx } from "@/components/ui";
import { LanguagePicker, useT } from "@/lib/i18n";

export default function Help() {
  return (
    <Suspense>
      <Guide />
    </Suspense>
  );
}

const guides = {
  customer: {
    tab: "I need help at home",
    start: ["/customer", "Find a worker"],
    steps: [
      { icon: Search, title: "Choose what is broken", text: "Tap a picture: electrician, plumber, cleaning and more." },
      { icon: MessagesSquare, title: "Send a request", text: "Pick a worker. Book at their price, or offer your own. Wait for them to accept." },
      { icon: IndianRupee, title: "Pay half", text: "Your money is held in UPI escrow. The worker does not get it yet." },
      { icon: Hammer, title: "The worker does the job", text: "Look at the work. If it is good, pay the other half." },
      { icon: KeyRound, title: "Tell the worker your code", text: "You get 6 numbers. Say them only when you are happy. Then the worker is paid." },
      { icon: Star, title: "Give stars", text: "5 stars means very good. It helps other people choose." },
    ],
  },
  worker: {
    tab: "I want work",
    start: ["/worker", "Open the worker screens"],
    steps: [
      { icon: Power, title: "Finish your profile", text: "Add your photo, prices and ID. An admin checks it. Then switch yourself on." },
      { icon: MessagesSquare, title: "Agree on a price", text: "A person near you sends a request. Accept it, or send your own price." },
      { icon: IndianRupee, title: "Wait for the first half", text: "Leave home only after the app says the first half is paid." },
      { icon: MapPin, title: "Go and do the work", text: "Tap I have arrived. Finish the job. Tap Work complete." },
      { icon: KeyRound, title: "Ask for the code", text: "The person pays the rest and tells you 6 numbers. Type them in the app." },
      { icon: HandCoins, title: "Get your money", text: "It goes to your bank or UPI. LabourSathi keeps only 1 rupee of every 100." },
    ],
  },
} as const;

const looks = ["bg-brand", "bg-sky", "bg-gold", "bg-white", "bg-navy text-white", "bg-good text-white"];

const questions = [
  ["What is the 6-number code?", "It is your proof that the job is done. The worker gets paid only after typing it. Never share it before the work is finished."],
  ["The work is bad. What do I do?", "Do not give the code. Tap Report a problem on your booking screen. Your money stays in escrow while support checks."],
  ["Can I pay the worker in cash?", "Please do not. If you pay outside the app, LabourSathi cannot protect your money."],
  ["Will the worker see my phone number?", "No. You talk in the app chat."],
  ["I feel unsafe.", "Call 112 for police help."],
];

const words = [
  ["Offer", "The price one person asks for."],
  ["First half, second half", "You pay in two parts: one before the work, one after."],
  ["Escrow", "The money is held safely in the middle and released only when the job is done."],
  ["ID check", "Workers show a government ID and an admin approves them."],
];

function Guide() {
  const t = useT();
  const [who, setWho] = useState<"customer" | "worker">(useSearchParams().get("for") === "worker" ? "worker" : "customer");
  const g = guides[who];

  return (
    <div className="mx-auto max-w-2xl overflow-x-clip px-4 pt-4 pb-16">
      <div className="scroll-progress" aria-hidden />
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <ButtonLink href={g.start[0]} variant="line" size="sm">{t("Close help")}</ButtonLink>
      </header>

      <LanguagePicker className="mt-6" />
      <h1 className="mt-6 text-[2.5rem] leading-[1.1] font-extrabold tracking-[-0.043em] sm:text-6xl">{t("How LabourSathi works")}</h1>
      <p className="mt-3 text-lg">{t("Short and simple. Tap Listen to hear it.")}</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        {(["customer", "worker"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={cx("min-h-14 rounded-full border-2 border-ink px-3 leading-tight font-extrabold", who === k ? "bg-navy text-white" : "bg-white")}>
            {t(guides[k].tab)}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <Listen text={g.steps.map((s, i) => `${i + 1}. ${t(s.title)}. ${t(s.text)}`).join(" ")} />
      </div>

      <ol className="mt-6 space-y-4">
        {g.steps.map((s, i) => (
          <li key={who + s.title}>
            <Reveal from={i % 2 ? "right" : "left"}>
              <div className={cx("flex gap-4 rounded-card border-2 border-ink p-5", looks[i])}>
                <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-2xl font-extrabold text-ink">{i + 1}</span>
                <div>
                  <h2 className="flex items-center gap-2 text-2xl leading-tight font-extrabold">{t(s.title)}</h2>
                  <p className="mt-1 text-lg">{t(s.text)}</p>
                  <s.icon aria-hidden className="mt-3 size-10" />
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal>
        <h2 className="mt-12 mb-3 text-3xl font-extrabold">{t("Common questions")}</h2>
        <div className="space-y-2">
          {questions.map(([q, a]) => (
            <details key={q} className="rounded-control border-2 border-ink bg-white p-4 open:bg-brand-tint">
              <summary className="text-lg font-bold">{t(q)}</summary>
              <p className="mt-2">{t(a)}</p>
              <Listen text={`${t(q)} ${t(a)}`} className="mt-3" />
            </details>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <h2 className="mt-12 mb-3 text-3xl font-extrabold">{t("Words we use")}</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {words.map(([w, m]) => (
            <div key={w} className="rounded-control border-2 border-ink bg-white p-4">
              <dt className="font-extrabold">{t(w)}</dt>
              <dd>{t(m)}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      <ButtonLink href={g.start[0]} size="lg" block className="mt-10">{t(g.start[1])}</ButtonLink>
    </div>
  );
}
