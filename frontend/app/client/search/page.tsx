"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Page } from "@/components/shell";
import { Reveal } from "@/components/reveal";
import { WorkerRow } from "@/components/worker-row";
import { Button, Card, cx, inputClass } from "@/components/ui";
import { useCatalog } from "@/lib/catalog";
import { categories, categoryName } from "@/lib/data";

export default function SearchPage() {
  return (
    <Suspense>
      <Results />
    </Suspense>
  );
}

const sorts = {
  km: "Nearest",
  rating: "Top rated",
  rate: "Lowest visit charge",
  years: "Most experienced",
} as const;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx("h-10 shrink-0 rounded-full border-2 border-ink px-4 text-sm font-bold", on ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
      {children}
    </button>
  );
}

function Results() {
  const params = useSearchParams();
  const { workers } = useCatalog();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState(params.get("c") ?? "");
  const [radius, setRadius] = useState(Number(params.get("r")) || 5);
  const [sort, setSort] = useState<keyof typeof sorts>("km");
  const [police, setPolice] = useState(false);
  const [today, setToday] = useState(false);

  const text = q.trim().toLowerCase();
  const list = workers
    .filter((w) => w.km <= radius && (!cat || w.categories.includes(cat as never)) && (!police || w.policeChecked) && (!today || w.availableToday))
    .filter((w) => !text || `${w.name} ${w.categories.map(categoryName).join(" ")} ${w.about}`.toLowerCase().includes(text))
    .sort((a, b) => (sort === "rating" ? b.rating - a.rating : sort === "years" ? b.years - a.years : a[sort] - b[sort]));

  const clear = () => { setQ(""); setCat(""); setPolice(false); setToday(false); setRadius(20); };

  return (
    <Page title="Find a worker" back="/client">
      <label className="relative block">
        <Search aria-hidden className="absolute top-3.5 left-3.5 size-5" />
        <span className="sr-only">Search</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search work or name" className={cx(inputClass, "pl-11")} />
      </label>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1">
        <Chip on={!cat} onClick={() => setCat("")}>All</Chip>
        {categories.map((c) => (
          <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Chip on={police} onClick={() => setPolice(!police)}>Police check</Chip>
        <Chip on={today} onClick={() => setToday(!today)}>Free today</Chip>
        <select aria-label="Search radius" value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="h-10 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold">
          {[5, 10, 20].map((r) => <option key={r} value={r}>Within {r} km</option>)}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} className="h-10 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold">
          {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <p role="status" className="font-semibold">{list.length} {list.length === 1 ? "worker" : "workers"} found</p>
      {list.length ? (
        <ul className="space-y-2">
          {list.map((w) => <li key={w.id}><Reveal><WorkerRow w={w} /></Reveal></li>)}
        </ul>
      ) : (
        <Card>
          <p className="text-lg font-bold">Nobody matches these filters.</p>
          <p className="text-ink-2">Widen the area to 20 km and clear the filters.</p>
          <Button variant="ink" className="mt-3" onClick={clear}>Widen search</Button>
        </Card>
      )}
    </Page>
  );
}
