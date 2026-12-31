"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LocationButton, type Spot } from "@/components/location";
import { NeedLogin } from "@/components/need-login";
import { PhotoButton, shrink } from "@/components/photos";
import { Page } from "@/components/shell";
import { WhenPicker } from "@/components/when-picker";
import { Avatar, Button, Card, ErrorNote, Field, Loading, Row, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { inr, split } from "@shared/money";
import { UNITS, unitLabel, type Booking, type Unit, type WorkerDetail } from "@shared/types";

export default function BookPage() {
  return (
    <Suspense>
      <NeedLogin role="customer">
        <Loader />
      </NeedLogin>
    </Suspense>
  );
}

function Loader() {
  const t = useT();
  const params = useSearchParams();
  const id = params.get("w") ?? "";
  const from = params.get("from");
  const { data, error } = useLoad<WorkerDetail>(`worker?id=${encodeURIComponent(id)}`);
  // "Book again" starts the form from the earlier booking.
  const last = useLoad<Booking>(from ? `booking?id=${encodeURIComponent(from)}` : null);
  const waiting = from && !last.data && !last.error;
  if (!data || waiting) return <Page title={t("Book")} back="/customer">{error ? <ErrorNote>{error}</ErrorNote> : <Loading />}</Page>;
  return <Form w={data} last={last.data?.workerId === data.id ? last.data : undefined} />;
}

function Pick({ name, options, value, onChange }: { name: string; options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([id, label]) => (
        <label key={id} className={cx("grid min-h-11 cursor-pointer place-items-center rounded-full border-2 border-ink px-4 py-1 text-center leading-tight font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", value === id ? "bg-brand" : "bg-white")}>
          <input type="radio" name={name} className="sr-only" checked={value === id} onChange={() => onChange(id)} />
          {label}
        </label>
      ))}
    </div>
  );
}

function Form({ w, last }: { w: WorkerDetail; last?: Booking }) {
  const router = useRouter();
  const { me, categories, fees } = useSession();
  const t = useT();
  const action = useAction();
  const [categoryId, setCategory] = useState((w.rates.find((r) => r.categoryId === last?.categoryId) ?? w.rates[0])?.categoryId ?? "");
  const rate = w.rates.find((r) => r.categoryId === categoryId);
  const units = UNITS.filter((u) => rate?.[u] != null);
  const [chosen, setUnit] = useState<Unit>(last?.unit ?? "fixed");
  const unit = units.includes(chosen) ? chosen : units[0];
  const [count, setCount] = useState(last?.units ?? 1);
  const [offer, setOffer] = useState("");
  const [kind, setKind] = useState(w.availableNow ? "instant" : "scheduled");
  const [emergency, setEmergency] = useState(false);
  const [at, setAt] = useState("");
  const [details, setDetails] = useState(last?.details ?? "");
  const [address, setAddress] = useState(last?.address ?? `${me!.address}, ${me!.city} ${me!.pin}`);
  const [spot, setSpot] = useState<Spot>(last?.pos ? { lat: last.pos[0], lng: last.pos[1] } : null);
  const [photos, setPhotos] = useState<string[]>([]);

  const listed = (rate?.[unit] ?? 0) * (unit === "fixed" ? 1 : count);
  const price = Number(offer) || listed;
  const money = split(price, fees.customer, fees.worker);
  const first = w.name.split(" ")[0];

  const send = () =>
    action.run(async () => {
      const { id } = await api<{ id: string }>("bookings", {
        workerId: w.id, categoryId, unit, units: count, offer: offer ? Number(offer) : null,
        kind, emergency: kind === "instant" && emergency, scheduledAt: at, details, address, ...spot,
      });
      // The booking exists now, so a photo that fails to upload must not lose it.
      for (const data of photos) await api("files", { kind: "booking", bookingId: id, data }).catch(() => {});
      router.push(`/customer/booking?id=${id}`);
    });

  return (
    <Page title={t("Book")} back={`/customer/worker?id=${w.id}`}>
      <Card className="flex items-center gap-3">
        <Avatar name={w.name} photoId={w.photoId} />
        <p className="font-bold">{w.name}</p>
      </Card>
      {last && <p role="status" className="font-semibold">{t("Filled in from booking {id}. Check it and send.", { id: last.id })}</p>}
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Card className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-bold">{t("Which work?")}</legend>
            <Pick name="category" value={categoryId} onChange={(v) => { setCategory(v); setOffer(""); }}
              options={w.rates.map((r) => [r.categoryId, t(categories.find((c) => c.id === r.categoryId)?.name ?? "Service")])} />
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">{t("How is it charged?")}</legend>
            <Pick name="unit" value={unit ?? ""} onChange={(v) => { setUnit(v as Unit); setCount(1); setOffer(""); }}
              options={units.map((u) => [u, `${inr(rate![u]!)} ${t(unitLabel[u])}`])} />
          </fieldset>
          {unit !== "fixed" && (
            <Field label={t(unit === "hourly" ? "How many hours?" : "How many days?")}>
              <input type="number" required min={1} max={unit === "hourly" ? 12 : 30} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass} />
            </Field>
          )}
          <Field
            label={unit === "fixed" ? t("Your budget: fixed total for the job (optional)") : t(unit === "hourly" ? "Your budget: total for {n} hours, not per hour (optional)" : "Your budget: total for {n} days, not per day (optional)", { n: count })}
            hint={t("Leave empty to use {amount}. A different price is sent to {name} to accept or change.", { amount: inr(listed), name: first })}>
            <input inputMode="numeric" placeholder={`₹ ${listed}`} value={offer} onChange={(e) => setOffer(e.target.value.replace(/\D/g, ""))} className={cx(inputClass, "tabular")} />
          </Field>
        </Card>

        <Card className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-bold">{t("When?")}</legend>
            <Pick name="kind" value={kind} onChange={setKind} options={[["instant", t("Now")], ["scheduled", t("Schedule for later")]]} />
          </fieldset>
          {kind === "instant" ? (
            <>
              {!w.availableNow && <p className="text-sm font-semibold text-bad">{t("{name} is not free now. Your request may not be answered quickly.", { name: first })}</p>}
              <label className="flex items-center gap-3 font-semibold">
                <input type="checkbox" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} className="size-5" />
                {t("This is an emergency")}
              </label>
            </>
          ) : (
            <WhenPicker days={w.days} start={w.start} end={w.end} value={at} onChange={setAt} />
          )}
          <Field label={t("What needs doing?")}><textarea required rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} className={cx(inputClass, "h-auto py-2")} /></Field>
          <PhotoButton label={photos.length ? t("{n} of 4 photos added", { n: photos.length }) : t("Add photos of the problem (optional)")} multiple
            onPick={async (files) => {
              const small = await Promise.all(files.slice(0, 4).map((f) => shrink(f)));
              setPhotos((p) => [...p, ...small].slice(0, 4));
            }} />
          <Field label={t("Address for the work")}><input required maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} /></Field>
          <LocationButton value={spot ?? (me!.lat != null ? { lat: me!.lat, lng: me!.lng! } : null)} onChange={setSpot} />
        </Card>

        <Card>
          <Row label={t("Price")} value={inr(money.price)} />
          <Row label={t("LabourSathi charge ({p}%)", { p: fees.customer })} value={inr(money.fee)} />
          <Row strong label={t("Total")} value={inr(money.clientTotal)} />
          <p className="text-sm text-ink-2">{t("You pay nothing until {name} accepts. Then {amount} goes into UPI escrow, and the rest after the work.", { name: first, amount: inr(money.advance) })}</p>
        </Card>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        {kind === "scheduled" && !at && <p className="text-center text-sm font-semibold">{t("Pick a day and time to continue.")}</p>}
        <Button type="submit" size="lg" block disabled={action.busy || !unit || (kind === "scheduled" && !at)}>{t(action.busy ? "Sending…" : "Send request")}</Button>
      </form>
    </Page>
  );
}
