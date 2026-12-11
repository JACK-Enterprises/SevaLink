"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleHelp, MapPin, Search } from "lucide-react";
import { Logo } from "@/components/brand";
import { LiveMap } from "@/components/map";
import { Reveal } from "@/components/reveal";
import { WorkerRow } from "@/components/worker-row";
import { ButtonLink, cx } from "@/components/ui";
import { useCatalog } from "@/lib/catalog";
import { categories, home, type CategoryId } from "@/lib/data";
import { inr } from "@shared/money";
import { useDemo } from "@/lib/store";

export default function ClientHome() {
  const router = useRouter();
  const demo = useDemo();
  const { workers } = useCatalog();
  const [cat, setCat] = useState<CategoryId | null>(null);
  const [picked, setPicked] = useState<string>();
  const [moving, setMoving] = useState(false);
  const near = workers.filter((w) => w.km <= 5 && (!cat || w.categories.includes(cat)));
  const shown = [...near].sort((a, b) => Number(b.id === picked) - Number(a.id === picked) || a.km - b.km);
  const live = demo.stage !== "negotiating" && demo.stage !== "completed";

  return (
    <div className="flex flex-1 flex-col lg:grid lg:h-[calc(100dvh-5.5rem)] lg:flex-none lg:grid-cols-[28rem_1fr]">
      <div className="relative h-[40dvh] min-h-64 lg:order-2 lg:h-full">
        <LiveMap center={home} pins={near.map((w) => ({ id: w.id, pos: w.pos, label: inr(w.rate) }))} selected={picked} onSelect={setPicked} />
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-center justify-between lg:hidden">
          <span className="pointer-events-auto rounded-full border-2 border-ink bg-white py-1.5 pr-4 pl-2"><Logo href="/client" size={26} /></span>
          <Link href="/help" className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-white px-4 font-bold">
            <CircleHelp aria-hidden className="size-5" /> Help
          </Link>
        </div>
      </div>

      <div className="relative z-[1000] -mt-5 flex-1 space-y-4 rounded-t-[32px] border-t-2 border-ink bg-ground p-4 lg:order-1 lg:mt-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-none lg:border-t-0 lg:border-r-2 lg:p-5">
        <button type="button" onClick={() => setMoving(!moving)} aria-expanded={moving} className="flex min-h-9 w-full items-center gap-2 text-left">
          <MapPin aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate"><b>Home</b> · 12th Main, Indiranagar, Bengaluru</span>
          <span className="text-sm font-semibold underline underline-offset-4">Change</span>
        </button>

        {moving && <p role="status" className="rounded-control border-2 border-ink bg-white p-3 text-sm">Saved addresses are not connected in this demo.</p>}

        {live && (
          <ButtonLink href="/client/booking" variant="ink" size="lg" block>
            <span className="flex-1">Job in progress with Ramesh</span>
            <span className="text-brand">Open</span>
          </ButtonLink>
        )}

        <form role="search" onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get("q"); router.push(`/client/search?q=${encodeURIComponent(String(q))}`); }}>
          <label className="flex h-14 items-center gap-3 rounded-lg border-2 border-ink bg-white px-4 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
            <Search aria-hidden className="size-5" />
            <span className="sr-only">Search for a service or worker</span>
            <input name="q" placeholder="What needs fixing?" className="min-w-0 flex-1 bg-transparent text-lg font-semibold focus:outline-none" />
          </label>
        </form>

        <h2 className="text-xl font-extrabold">What do you need help with?</h2>

        <div role="group" aria-label="Filter by service" className="grid grid-cols-3 gap-2">
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => { setCat(cat === c.id ? null : c.id); setPicked(undefined); }}
              className={cx("flex min-h-28 flex-col items-start justify-between rounded-control border-2 border-ink p-2.5 text-left text-sm font-bold", c.tile, cat === c.id && "outline-4 outline-offset-2 outline-ink", cat && cat !== c.id && "opacity-60")}>
              <c.icon aria-hidden className="size-6" />
              <span className="leading-tight">{c.name}<span className="block text-[0.72rem] leading-tight font-medium">{c.hint}</span></span>
            </button>
          ))}
        </div>

        <Link href="/help" className="block rounded-control border-2 border-ink bg-brand p-4">
          <span className="block font-extrabold">First time here?</span>
          <span className="block text-sm">Pick a worker, agree the price, pay safely. See how it works.</span>
        </Link>

        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-extrabold">{near.length} {near.length === 1 ? "worker" : "workers"} near you</h1>
          <Link href={cat ? `/client/search?c=${cat}` : "/client/search"} className="py-1 font-semibold underline underline-offset-4">See all</Link>
        </div>

        {shown.length ? (
          <ul className="space-y-2">
            {shown.map((w) => (
              <li key={w.id}><Reveal><WorkerRow w={w} selected={w.id === picked} /></Reveal></li>
            ))}
          </ul>
        ) : (
          <div className="rounded-card border-2 border-ink bg-white p-5">
            <p className="font-bold">No one is online for this nearby.</p>
            <p className="text-ink-2">Try a wider search area.</p>
            <ButtonLink href={`/client/search?c=${cat}&r=10`} variant="ink" className="mt-3">Search 10 km</ButtonLink>
          </div>
        )}
      </div>
    </div>
  );
}
