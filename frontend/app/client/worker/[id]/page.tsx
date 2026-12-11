"use client";

import { notFound, useParams } from "next/navigation";
import { Star } from "lucide-react";
import { Page } from "@/components/shell";
import { Reveal } from "@/components/reveal";
import { WorkArt } from "@/components/work-art";
import { Avatar, ButtonLink, Card, PoliceChecked, Rating, Row, Tag, Verified } from "@/components/ui";
import { useCatalog } from "@/lib/catalog";
import { categoryName, portfolio } from "@/lib/data";
import { inr } from "@shared/money";

export default function WorkerProfile() {
  const { workers, reviews } = useCatalog();
  const w = workers.find((x) => x.id === useParams().id);
  if (!w) notFound();
  const theirs = reviews.filter((r) => r.workerId === w.id);

  return (
    <Page title="Worker profile" back="/client">
      <Card>
        <div className="flex items-center gap-4">
          <Avatar name={w.name} size={72} />
          <div>
            <h2 className="text-2xl leading-tight font-bold">{w.name}</h2>
            <p className="text-ink-2">{w.categories.map(categoryName).join(", ")}</p>
            <Rating value={w.rating} jobs={w.jobs} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Verified />
          {w.policeChecked && <PoliceChecked />}
          <Tag tone={w.availableToday ? "warn" : "neutral"}>{w.availableToday ? "Free today" : "Busy today"}</Tag>
        </div>
        <p className="mt-3">{w.about}</p>
        <div className="mt-3 border-t border-line pt-2">
          <Row label="Visit charge from" value={inr(w.rate)} />
          <Row label="Experience" value={`${w.years} years`} />
          <Row label="Distance" value={`${w.km} km, about ${w.etaMin} min`} />
          <Row label="Speaks" value={w.languages.join(", ")} />
          <Row label="Working hours" value={w.hours} />
        </div>
      </Card>

      {w.id === "ramesh" && (
        <section>
          <h2 className="mb-2 text-xl font-bold">Past work</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {portfolio.map((p, i) => (
              <li key={p.title}><Reveal from="pop" delay={i * 90}>
                <WorkArt kind={p.art} label={p.title} />
                <p className="mt-1.5 font-semibold">{p.title}</p>
                <p className="text-sm text-ink-2">{p.tag} · {p.date}</p>
              </Reveal></li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xl font-bold">Reviews</h2>
        {theirs.length ? (
          <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
            {theirs.map((r) => (
              <li key={r.by + r.when} className="py-3">
                <p className="flex items-center gap-2">
                  <b>{r.by}</b>
                  <span className="inline-flex" aria-label={`${r.stars} out of 5 stars`}>
                    {Array.from({ length: r.stars }, (_, i) => <Star key={i} aria-hidden className="size-3.5 fill-mustard text-ink" />)}
                  </span>
                  <span className="ml-auto text-sm text-ink-2">{r.when}</span>
                </p>
                <p>{r.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="text-ink-2">No written reviews yet. Ratings appear here after completed jobs.</Card>
        )}
      </section>

      <div className="sticky bottom-[4.75rem] lg:bottom-4">
        <ButtonLink href={`/client/request/${w.id}`} size="lg" block >Request {w.name.split(" ")[0]}</ButtonLink>
      </div>
    </Page>
  );
}
