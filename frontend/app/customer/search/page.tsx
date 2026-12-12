"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useHere } from "@/components/location";
import { Reveal } from "@/components/reveal";
import { Page } from "@/components/shell";
import { Button, Card, ErrorNote, Loading, cx, inputClass } from "@/components/ui";
import { WorkerRow } from "@/components/worker-row";
import { useLoad } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { WorkerCard } from "@shared/types";

export default function SearchPage() {
  return (
    <Suspense>
      <Results />
    </Suspense>
  );
}

const sorts = { match: "Best match", near: "Nearest", rating: "Top rated", price: "Lowest price", experience: "Most experienced" };

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx("h-10 shrink-0 rounded-full border-2 border-ink px-4 text-sm font-bold", on ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
      {children}
    </button>
  );
}

function Results() {
  const params = useSearchParams();
  const { me, categories } = useSession();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(params.get("c") ?? "");
  const [radius, setRadius] = useState("");
  const [sort, setSort] = useState(params.get("sos") ? "near" : "match");
  const [now, setNow] = useState(params.get("now") === "1");
  const [fav, setFav] = useState(false);
  const { here } = useHere();
  const query = new URLSearchParams({ q, cat, radius, sort, now: now ? "1" : "", fav: fav ? "1" : "", me: me?.id ?? "" });
  if (here) {
    query.set("lat", here.lat.toFixed(3));
    query.set("lng", here.lng.toFixed(3));
  }
  const { data, error } = useLoad<WorkerCard[]>(`workers?${query}`);
  const clear = () => { setQ(""); setCat(""); setRadius(""); setNow(false); setFav(false); };
  const select = "h-10 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold";

  return (
    <Page title={params.get("sos") ? "Help needed now" : "Find a worker"} back="/customer">
      {params.get("sos") && <p className="rounded-control border-2 border-ink bg-bad-tint p-3 font-semibold">Fire, gas leak or someone hurt? Call 112 first.</p>}
      <label className="relative block">
        <Search aria-hidden className="absolute top-3.5 left-3.5 size-5" />
        <span className="sr-only">Search</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search work or name" className={cx(inputClass, "pl-11")} />
      </label>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        <Chip on={!cat} onClick={() => setCat("")}>All</Chip>
        {categories.map((c) => <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>)}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Chip on={now} onClick={() => setNow(!now)}>Free now</Chip>
        {me?.role === "customer" && <Chip on={fav} onClick={() => setFav(!fav)}>Favourites</Chip>}
        <select aria-label="Distance" value={radius} onChange={(e) => setRadius(e.target.value)} className={select}>
          <option value="">Any distance</option>
          {[5, 10, 20].map((r) => <option key={r} value={r}>Within {r} km</option>)}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className={select}>
          {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          <p role="status" className="font-semibold">{data.length} {data.length === 1 ? "worker" : "workers"} found</p>
          {data.length ? (
            <ul className="space-y-2">{data.map((w) => <li key={w.id}><Reveal><WorkerRow w={w} category={cat} /></Reveal></li>)}</ul>
          ) : (
            <Card>
              <p className="text-lg font-bold">Nobody matches these filters.</p>
              <p className="text-ink-2">Clear them to see everyone.</p>
              <Button variant="ink" className="mt-3" onClick={clear}>Clear filters</Button>
            </Card>
          )}
        </>
      )}
    </Page>
  );
}
