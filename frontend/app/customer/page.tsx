"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleHelp, LocateFixed, MapPin, Search, Siren } from "lucide-react";
import { Logo } from "@/components/brand";
import { BookingItem } from "@/components/booking-list";
import { about, useHere } from "@/components/location";
import { LiveMap } from "@/components/map";
import { Reveal } from "@/components/reveal";
import { BellLink } from "@/components/shell";
import { ButtonLink, Card, ErrorNote, Loading, cx } from "@/components/ui";
import { WorkerRow } from "@/components/worker-row";
import { useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { fromPrice } from "@/lib/format";
import { iconFor, tileFor } from "@/lib/look";
import { useSession } from "@/lib/session";
import { isOpen, type BookingRow, type WorkerCard } from "@shared/types";

const fallback: [number, number] = [15.2165, 79.9042]; // Kandukur, until we know where you are

export default function CustomerHome() {
  const router = useRouter();
  const t = useT();
  const { me, categories, announcements } = useSession();
  const [cat, setCat] = useState("");
  const [picked, setPicked] = useState<string>();
  const { here, problem, busy, locate } = useHere();
  const at = here ? `&lat=${here.lat.toFixed(3)}&lng=${here.lng.toFixed(3)}` : "";
  const workers = useLoad<WorkerCard[]>(`workers?cat=${cat}&me=${me?.id ?? ""}${at}`, 20000);
  const bookings = useLoad<BookingRow[]>(me?.role === "customer" ? "bookings" : null, 10000);
  const list = workers.data ?? [];
  const saved = me?.lat != null ? ([me.lat, me.lng] as [number, number]) : null;
  const home: [number, number] = here ? [here.lat, here.lng] : (saved ?? fallback);
  const shown = [...list].sort((a, b) => Number(b.id === picked) - Number(a.id === picked)).slice(0, 8);
  const active = bookings.data?.filter((b) => isOpen(b.state)).slice(0, 2) ?? [];

  return (
    <div className="flex flex-1 flex-col lg:grid lg:h-[calc(100dvh-5.5rem)] lg:flex-none lg:grid-cols-[28rem_1fr]">
      <div className="relative h-[46dvh] min-h-72 lg:order-2 lg:h-full">
        <LiveMap center={home} label={t(here ? "You are here" : "Your address")} pins={list.flatMap((w) => (w.pos ? [{ id: w.id, pos: w.pos, label: fromPrice(w.rates, cat)?.amount ?? "" }] : []))} selected={picked} onSelect={setPicked} />
        <button type="button" onClick={locate} disabled={busy} aria-label={t("Show where I am now")} className="absolute right-3 bottom-8 z-[1000] grid size-12 place-items-center rounded-full border-2 border-ink bg-white hover:bg-brand-tint disabled:opacity-60">
          <LocateFixed aria-hidden className={cx("size-5", busy && "animate-pulse")} />
        </button>
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-center justify-between gap-2 lg:hidden">
          <span className="pointer-events-auto rounded-full border-2 border-ink bg-white py-1.5 pr-4 pl-2"><Logo href="/customer" size={26} /></span>
          <span className="pointer-events-auto flex gap-2">
            <BellLink />
            <Link href="/help" aria-label={t("Help")} className="grid size-11 place-items-center rounded-full border-2 border-ink bg-white"><CircleHelp aria-hidden className="size-5" /></Link>
          </span>
        </div>
      </div>

      <div className="relative z-[1000] -mt-5 flex-1 space-y-4 rounded-t-[32px] border-t-2 border-ink bg-ground p-4 lg:order-1 lg:mt-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-none lg:border-t-0 lg:border-r-2 lg:p-5">
        <h1 className="text-2xl leading-tight font-extrabold text-navy">{me ? t("Hello, {name}", { name: me.name.split(" ")[0] }) : t("Find Work. Find Workers.")}</h1>
        <div>
          <p className="flex items-center gap-2">
            <MapPin aria-hidden className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{me ? <><b>{me.address}</b> · {me.city}</> : t("Log in to book a worker")}</span>
            <Link href={me ? "/customer/account" : "/login"} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{t(me ? "Change" : "Log in")}</Link>
          </p>
          <p role="status" className="text-sm text-ink-2">
            {here ? t("Map and distances are from where you are now (within about {d}).", { d: about(here.accuracy) }) : busy ? t("Finding where you are…") : `${t(problem)} ${t(saved ? "Showing your saved address for now." : "Showing Kandukur for now.")}`}
          </p>
        </div>

        {announcements.map((a) => (
          <Card key={a.id} className="bg-sky p-4">
            <p className="font-extrabold">{a.title}</p>
            {a.body && <p className="text-sm">{a.body}</p>}
          </Card>
        ))}

        {active.map((b) => <BookingItem key={b.id} b={b} side="customer" />)}

        <form role="search" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get("q"); router.push(`/customer/search?q=${encodeURIComponent(String(q))}`); }}>
          <label className="flex h-14 items-center gap-3 rounded-lg border-2 border-ink bg-white px-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
            <Search aria-hidden className="size-5" />
            <span className="sr-only">{t("Search for a service or worker")}</span>
            <input name="q" placeholder={t("What needs fixing?")} className="min-w-0 flex-1 bg-transparent text-lg font-semibold focus:outline-none" />
          </label>
        </form>

        <h2 className="text-xl font-extrabold">{t("What do you need help with?")}</h2>
        <div role="group" aria-label={t("Filter by service")} className="grid grid-cols-3 gap-2">
          {categories.map((c, i) => {
            const Icon = iconFor(c.icon);
            return (
              <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => { setCat(cat === c.id ? "" : c.id); setPicked(undefined); }}
                className={cx("flex min-h-28 flex-col items-start justify-between gap-2 rounded-control border-2 border-ink p-2 text-left text-[0.8rem] font-bold [overflow-wrap:anywhere]", tileFor(i), cat === c.id && "outline-4 outline-offset-2 outline-ink", cat && cat !== c.id && "opacity-60")}>
                <Icon aria-hidden className="size-6" />
                <span className="leading-tight">{t(c.name)}<span className="block text-[0.72rem] leading-tight font-medium">{t(c.hint)}</span></span>
              </button>
            );
          })}
        </div>

        <ButtonLink href={`/customer/search?now=1${cat ? `&c=${cat}` : ""}&sos=1`} variant="danger" block>
          <Siren aria-hidden className="size-4.5" /> {t("Emergency: who can come now?")}
        </ButtonLink>

        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold">{t("Workers for you")}</h2>
          <Link href={cat ? `/customer/search?c=${cat}` : "/customer/search"} className="py-1 font-semibold underline underline-offset-4">{t("See all")}</Link>
        </div>

        {workers.error && <ErrorNote>{workers.error}</ErrorNote>}
        {!workers.data ? (
          !workers.error && <Loading />
        ) : shown.length ? (
          <ul className="space-y-2">
            {shown.map((w) => <li key={w.id}><Reveal><WorkerRow w={w} category={cat} selected={w.id === picked} /></Reveal></li>)}
          </ul>
        ) : (
          <Card>
            <p className="font-bold">{t(cat ? "No approved workers yet for this service." : "No approved workers yet.")}</p>
            <p className="text-ink-2">{t("Try another service, or check again later.")}</p>
          </Card>
        )}
      </div>
    </div>
  );
}
