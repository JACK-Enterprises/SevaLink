"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Heart, Star } from "lucide-react";
import { Photos } from "@/components/photos";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Loading, Rating, Row, Tag, Verified, cx } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { DAYS } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";
import { UNITS, unitLabel, type WorkerDetail } from "@shared/types";

export default function WorkerPage() {
  return (
    <Suspense>
      <Profile />
    </Suspense>
  );
}

function Profile() {
  const id = useSearchParams().get("id") ?? "";
  const { me, categories } = useSession();
  const t = useT();
  const { data: w, error, reload } = useLoad<WorkerDetail>(`worker?id=${encodeURIComponent(id)}&me=${me?.id ?? ""}`);
  const action = useAction();
  if (!w) return <Page title={t("Worker profile")} back="/customer">{error ? <ErrorNote>{error}</ErrorNote> : <Loading />}</Page>;

  const favourite = () => action.run(async () => { await api("favourite", { workerId: w.id, on: !w.favourite }); reload(); });

  return (
    <Page title={t("Worker profile")} back="/customer/search">
      <Card>
        <div className="flex items-center gap-4">
          <Avatar name={w.name} photoId={w.photoId} size={72} />
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl leading-tight font-bold">{w.name}</h2>
            <p className="text-ink-2">{w.city}{w.km != null && ` · ${t("{km} km away", { km: w.km })}`}</p>
            <Rating value={w.rating} count={w.reviews} />
          </div>
          {me?.role === "customer" && (
            <button type="button" aria-pressed={w.favourite} aria-label={t(w.favourite ? "Remove from favourites" : "Add to favourites")} disabled={action.busy} onClick={favourite} className="grid size-11 shrink-0 place-items-center self-start rounded-full border-2 border-ink bg-white hover:bg-brand-tint">
              <Heart aria-hidden className={cx("size-5", w.favourite && "fill-bad text-bad")} />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {w.badges.id && <Verified />}
          {w.badges.address && <Tag tone="good">{t("Address checked")}</Tag>}
          {w.badges.skills && <Tag tone="good">{t("Skills checked")}</Tag>}
          {w.badges.police && <Tag tone="good">{t("Police check")}</Tag>}
          <Tag tone={w.availableNow ? "warn" : "neutral"}>{t(w.availableNow ? "Free now" : "Not free now")}</Tag>
        </div>
        {w.about && <p className="mt-3">{w.about}</p>}
        <div className="mt-3 border-t border-line pt-2">
          <Row label={t("Skills")} value={w.skills || t("Not given")} />
          <Row label={t("Experience")} value={t("{n} years", { n: w.years })} />
          <Row label={t("Speaks")} value={w.languages || t("Not given")} />
          <Row label={t("Works")} value={`${w.days.length === 7 ? t("Every day") : w.days.map((d) => t(DAYS[d])).join(", ")}, ${w.start}–${w.end}`} />
          <Row label={t("Jobs done here")} value={w.jobs} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 font-bold">{t("Prices")}</h2>
        {w.rates.map((r) => (
          <Row key={r.categoryId} label={t(categories.find((c) => c.id === r.categoryId)?.name ?? "Service")}
            value={UNITS.filter((u) => r[u] != null).map((u) => <span key={u} className="block">{inr(r[u]!)} {t(unitLabel[u])}</span>)} />
        ))}
      </Card>

      {w.portfolio.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-bold">{t("Past work")}</h2>
          <Photos photos={w.portfolio} />
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xl font-bold">{t("Reviews")}</h2>
        {w.reviewList.length ? (
          <ul className="divide-y divide-line rounded-card border-2 border-ink bg-white px-5">
            {w.reviewList.map((r) => (
              <li key={r.id} className="py-3">
                <p className="flex items-center gap-2">
                  <b>{r.by}</b>
                  <span className="inline-flex" aria-label={t("{n} stars", { n: r.stars })}>
                    {Array.from({ length: r.stars }, (_, i) => <Star key={i} aria-hidden className="size-3.5 fill-gold text-ink" />)}
                  </span>
                  <span className="ml-auto text-sm text-ink-2">{r.when}</span>
                </p>
                <p>{r.comment}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="text-ink-2">{t("No reviews yet. They appear after completed jobs.")}</Card>
        )}
      </section>

      {action.error && <ErrorNote>{action.error}</ErrorNote>}
      <div className="sticky bottom-[5rem] lg:bottom-4">
        {!me || me.role === "customer" ? (
          <ButtonLink href={`/customer/book?w=${w.id}`} size="lg" block>{t("Book {name}", { name: w.name.split(" ")[0] })}</ButtonLink>
        ) : (
          <Button size="lg" block disabled>{t("Only customers can book")}</Button>
        )}
      </div>
    </Page>
  );
}
