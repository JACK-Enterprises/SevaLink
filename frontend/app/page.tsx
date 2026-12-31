"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, IndianRupee, KeyRound, MessagesSquare, Siren } from "lucide-react";
import { Logo } from "@/components/brand";
import { Reveal } from "@/components/reveal";
import { ButtonLink, cx } from "@/components/ui";
import { LanguagePicker, useT } from "@/lib/i18n";
import { iconFor, tileFor } from "@/lib/look";
import { useSession, homeFor } from "@/lib/session";
import { inr, split } from "@shared/money";

const steps = [
  { icon: BadgeCheck, title: "Pick a worker", text: "See who is near you on the map. An admin approves every worker.", look: "bg-sky", span: "lg:col-span-5" },
  { icon: MessagesSquare, title: "Agree on a price", text: "Chat and bargain. Once you both say yes, the price stays the same.", look: "bg-navy text-white", span: "lg:col-span-7" },
  { icon: IndianRupee, title: "Pay half to start", text: "Your payment is held in UPI escrow. The worker does not get it yet.", look: "bg-gold", span: "lg:col-span-7" },
  { icon: KeyRound, title: "Happy? Give your code", text: "Check the work, pay the rest, then tell the worker your 6 numbers.", look: "bg-royal text-white", span: "lg:col-span-5" },
];

const faq = [
  ["Is my money safe?", "You pay half before the work and half after. It is held in UPI escrow. The worker is paid only when you give your code."],
  ["What if the work is bad?", "Do not give your code. Report the problem, and your money stays in escrow while support checks."],
  ["Do I need to type a lot?", "No. Tap pictures and buttons. Many screens can also read themselves aloud."],
];

export default function Landing() {
  const { me, categories, mode, fees } = useSession();
  const t = useT();
  const example = split(2000, fees.customer, fees.worker);
  return (
    <div className="overflow-x-clip">
      <div className="scroll-progress" aria-hidden />
      <p className="border-b-2 border-ink bg-brand-tint px-4 py-2 text-center text-sm font-medium">
        {t(mode.sms ? "Test version: payments are simulated." : "Test version: payments and SMS codes are simulated.")}
      </p>

      <section className="on-dark bg-navy text-white">
        <div className="mx-auto max-w-[1200px] px-4 pt-4">
          <header className="flex items-center justify-between gap-2 rounded-lg border-2 border-ink bg-white p-2 pl-3 text-ink sm:pl-6">
            <Logo />
            <nav className="hidden gap-8 font-medium md:flex">
              <a href="#services" className="inline-flex min-h-11 items-center hover:underline">{t("Services")}</a>
              <a href="#how" className="inline-flex min-h-11 items-center hover:underline">{t("How it works")}</a>
              <a href="#workers" className="inline-flex min-h-11 items-center hover:underline">{t("For workers")}</a>
              <Link href="/help" className="inline-flex min-h-11 items-center hover:underline">{t("Help")}</Link>
            </nav>
            <ButtonLink href={me ? homeFor(me.role) : "/login"}>{t(me ? "My screens" : "Log in")}</ButtonLink>
          </header>
          <div className="mt-4 flex justify-center">
            <LanguagePicker />
          </div>
        </div>

        <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-10 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <p className="mb-3 text-xl font-extrabold text-brand">{t("Find Work. Find Workers.")}</p>
            <h1 className="text-[2.75rem] leading-[1.05] font-extrabold tracking-[-0.043em] sm:text-7xl">{t("Home help nearby, at your price.")}</h1>
            <p className="mt-6 max-w-md text-xl">{t("Something broken, or need cleaning? Pick a worker near you, agree the price, and pay safely.")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/customer" size="lg">{t("Book a worker")} <ArrowRight aria-hidden className="size-5" /></ButtonLink>
              <ButtonLink href="/register?role=worker" variant="line" size="lg">{t("I want work")}</ButtonLink>
            </div>
            <Link href="/help" className="mt-4 inline-block py-2 font-bold underline underline-offset-4">{t("New here? See how it works")}</Link>
          </div>

          <figure aria-label={t("Preview of a booking: an agreed price and the completion code")} className="hero-drift mx-auto w-full max-w-[21rem] rotate-2 rounded-[56px] border-2 border-ink bg-ink p-3 text-ink">
            <div className="space-y-3 rounded-[44px] bg-ground p-4 py-8">
              <p className="mr-8 rounded-control border-2 border-ink bg-white px-4 py-2">{t("I can come today. Parts included.")}</p>
              <div className="ml-6 rounded-control border-2 border-ink bg-white p-4">
                <p className="text-sm">{t("{name} offered {amount}", { name: "Ramesh", amount: inr(800) })}</p>
                <p className="tabular text-4xl font-extrabold tracking-[-0.043em]">{inr(800)}</p>
                <p className="mt-2 rounded-full border-2 border-ink bg-brand py-2 text-center font-bold">{t("Accept")}</p>
              </div>
              <div className="rounded-card border-2 border-ink bg-navy p-4 text-center text-white">
                <p className="font-bold">{t("Your completion code")}</p>
                <p className="mt-2 flex justify-center gap-1">
                  {"482913".split("").map((d, i) => (
                    <span key={i} className="grid h-11 w-9 place-items-center rounded-lg border-2 border-ink bg-white text-2xl font-extrabold text-ink">{d}</span>
                  ))}
                </p>
              </div>
            </div>
          </figure>
        </div>
      </section>

      <section id="services" className="on-dark border-y-2 border-ink bg-royal text-white">
        <div className="mx-auto max-w-[1200px] px-4 py-16 lg:py-20">
          <h2 className="text-4xl leading-[1.15] font-extrabold tracking-[-0.043em] sm:text-[3.2rem]">{t("What needs fixing?")}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
            {categories.map((c, i) => {
              const Icon = iconFor(c.icon);
              return (
                <li key={c.id}><Reveal from="pop" delay={(i % 3) * 90}>
                  <Link href={`/customer/search?c=${c.id}`} className={cx("flex min-h-40 flex-col justify-between gap-3 rounded-card border-2 border-ink p-4 transition-transform [overflow-wrap:anywhere] hover:-translate-y-0.5 sm:p-5", tileFor(i))}>
                    <Icon aria-hidden className="size-9" />
                    <span>
                      <span className="block text-xl leading-tight font-extrabold tracking-[-0.024em] sm:text-2xl">{t(c.name)}</span>
                      <span className="block text-sm font-medium">{t(c.hint)}</span>
                    </span>
                  </Link>
                </Reveal></li>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-[1200px] px-4 py-16 lg:py-20">
        <h2 className="max-w-3xl text-4xl leading-[1.15] font-extrabold tracking-[-0.043em] sm:text-[3.2rem]">{t("Your money moves only when the job does")}</h2>
        <ol className="mt-8 grid gap-4 lg:grid-cols-12">
          {steps.map((s, i) => (
            <li key={s.title} className={s.span}>
              <Reveal from={i % 2 ? "right" : "left"} className="h-full">
              <div className={cx("h-full rounded-card border-2 border-ink p-6 lg:min-h-52", s.look)}>
              <div className="flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-full border-2 border-ink bg-white text-2xl font-extrabold text-ink">{i + 1}</span>
                <s.icon aria-hidden className="size-9" />
              </div>
              <h3 className="mt-6 text-2xl font-extrabold">{t(s.title)}</h3>
              <p className="mt-1 max-w-md text-lg">{t(s.text)}</p>
              </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mx-auto max-w-3xl px-4 pb-20">
        <h2 id="faq" className="text-4xl leading-[1.15] font-extrabold tracking-[-0.043em]">{t("Questions people ask")}</h2>
        <div className="mt-6 space-y-3">
          {faq.map(([q, a], i) => (
            <Reveal key={q} delay={i * 60}>
              <details className="rounded-control border-2 border-ink bg-white p-5 open:bg-brand-tint">
                <summary className="text-lg font-bold">{t(q)}</summary>
                <p className="mt-2">{t(a)}</p>
              </details>
            </Reveal>
          ))}
        </div>
        <ButtonLink href="/help" variant="line" className="mt-6">{t("Read the full guide")}</ButtonLink>
      </section>

      <section id="workers" className="on-dark border-y-2 border-ink bg-navy text-white">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <h2 className="text-4xl leading-[1.15] font-extrabold tracking-[-0.043em] text-brand sm:text-[3.2rem]">{t("Keep {n} of every 100 rupees", { n: 100 - fees.worker })}</h2>
            <p className="mt-4 max-w-md text-lg">{t("LabourSathi takes {w}% from you and {c}% from the customer on a completed job. No lead fees, no daily charge.", { w: fees.worker, c: fees.customer })}</p>
            <ButtonLink href="/register?role=worker" size="lg" className="mt-8">{t("Join as a worker")}</ButtonLink>
          </div>
          <Reveal from="pop">
          <div className="grid grid-cols-2 gap-4 text-ink">
            <div className="col-span-2 rounded-card border-2 border-ink bg-white p-6">
              <p className="text-sm font-bold">{t("On a {amount} job", { amount: inr(2000) })}</p>
              <p className="tabular text-5xl font-extrabold tracking-[-0.043em]">{inr(example.payout)}</p>
              <p>{t("goes to your UPI ID or bank account.")}</p>
            </div>
            <div className="rounded-card border-2 border-ink bg-sky p-5">
              <BadgeCheck aria-hidden className="size-8" />
              <p className="mt-4 font-bold">{t("ID check and admin approval for workers")}</p>
            </div>
            <div className="rounded-card border-2 border-ink bg-brand p-5">
              <Siren aria-hidden className="size-8" />
              <p className="mt-4 font-bold">{t("Phone numbers stay hidden")}</p>
            </div>
          </div>
          </Reveal>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-10">
        <p className="text-sm text-ink-2">{t("LabourSathi test version. No real payments are taken.")}</p>
        <div className="flex gap-2">
          <ButtonLink href="/help" variant="line" size="sm">{t("Help")}</ButtonLink>
          <ButtonLink href="/login" variant="line" size="sm">{t("Log in")}</ButtonLink>
        </div>
      </footer>
    </div>
  );
}
