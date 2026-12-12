"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LocationButton, type Spot } from "@/components/location";
import { NeedLogin } from "@/components/need-login";
import { PhotoButton, shrink } from "@/components/photos";
import { Page } from "@/components/shell";
import { Avatar, Button, Card, ErrorNote, Field, Loading, Row, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { useSession } from "@/lib/session";
import { inr, split } from "@shared/money";
import { UNITS, unitLabel, type Unit, type WorkerDetail } from "@shared/types";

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
  const id = useSearchParams().get("w") ?? "";
  const { data, error } = useLoad<WorkerDetail>(`worker?id=${encodeURIComponent(id)}`);
  if (!data) return <Page title="Book" back="/customer">{error ? <ErrorNote>{error}</ErrorNote> : <Loading />}</Page>;
  return <Form w={data} />;
}

function Pick({ name, options, value, onChange }: { name: string; options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([id, label]) => (
        <label key={id} className={cx("grid min-h-11 cursor-pointer place-items-center rounded-full border-2 border-ink px-4 font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", value === id ? "bg-brand" : "bg-white")}>
          <input type="radio" name={name} className="sr-only" checked={value === id} onChange={() => onChange(id)} />
          {label}
        </label>
      ))}
    </div>
  );
}

function Form({ w }: { w: WorkerDetail }) {
  const router = useRouter();
  const { me, categories } = useSession();
  const action = useAction();
  const [categoryId, setCategory] = useState(w.rates[0]?.categoryId ?? "");
  const rate = w.rates.find((r) => r.categoryId === categoryId);
  const units = UNITS.filter((u) => rate?.[u] != null);
  const [chosen, setUnit] = useState<Unit>("fixed");
  const unit = units.includes(chosen) ? chosen : units[0];
  const [count, setCount] = useState(1);
  const [offer, setOffer] = useState("");
  const [kind, setKind] = useState(w.availableNow ? "instant" : "scheduled");
  const [emergency, setEmergency] = useState(false);
  const [at, setAt] = useState("");
  const [details, setDetails] = useState("");
  const [address, setAddress] = useState(`${me!.address}, ${me!.city} ${me!.pin}`);
  const [spot, setSpot] = useState<Spot>(null);
  const [photos, setPhotos] = useState<string[]>([]);

  const listed = (rate?.[unit] ?? 0) * (unit === "fixed" ? 1 : count);
  const price = Number(offer) || listed;
  const money = split(price);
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
    <Page title="Book" back={`/customer/worker?id=${w.id}`}>
      <Card className="flex items-center gap-3">
        <Avatar name={w.name} photoId={w.photoId} />
        <p className="font-bold">{w.name}</p>
      </Card>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Card className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-bold">Which work?</legend>
            <Pick name="category" value={categoryId} onChange={(v) => { setCategory(v); setOffer(""); }}
              options={w.rates.map((r) => [r.categoryId, categories.find((c) => c.id === r.categoryId)?.name ?? "Service"])} />
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">How is it charged?</legend>
            <Pick name="unit" value={unit ?? ""} onChange={(v) => { setUnit(v as Unit); setCount(1); setOffer(""); }}
              options={units.map((u) => [u, `${inr(rate![u]!)} ${unitLabel[u]}`])} />
          </fieldset>
          {unit !== "fixed" && (
            <Field label={unit === "hourly" ? "How many hours?" : "How many days?"}>
              <input type="number" required min={1} max={unit === "hourly" ? 12 : 30} value={count} onChange={(e) => setCount(Number(e.target.value))} className={inputClass} />
            </Field>
          )}
          <Field label="Your price (optional)" hint={`Leave empty to use ${inr(listed)}. A different price is sent to ${first} to accept or change.`}>
            <input inputMode="numeric" placeholder={`₹ ${listed}`} value={offer} onChange={(e) => setOffer(e.target.value.replace(/\D/g, ""))} className={cx(inputClass, "tabular")} />
          </Field>
        </Card>

        <Card className="space-y-4">
          <fieldset>
            <legend className="mb-2 font-bold">When?</legend>
            <Pick name="kind" value={kind} onChange={setKind} options={[["instant", "Now"], ["scheduled", "Choose a time"]]} />
          </fieldset>
          {kind === "instant" ? (
            <>
              {!w.availableNow && <p className="text-sm font-semibold text-bad">{first} is not free now. Your request may not be answered quickly.</p>}
              <label className="flex items-center gap-3 font-semibold">
                <input type="checkbox" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} className="size-5" />
                This is an emergency
              </label>
            </>
          ) : (
            <Field label="Day and time" hint={`${first} works from ${w.start} to ${w.end}. India time.`}>
              <input type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} className={inputClass} />
            </Field>
          )}
          <Field label="What needs doing?"><textarea required rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} className={cx(inputClass, "h-auto py-2")} /></Field>
          <PhotoButton label={photos.length ? `${photos.length} of 4 photos added` : "Add photos of the problem (optional)"} multiple
            onPick={async (files) => {
              const small = await Promise.all(files.slice(0, 4).map((f) => shrink(f)));
              setPhotos((p) => [...p, ...small].slice(0, 4));
            }} />
          <Field label="Address for the work"><input required maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} /></Field>
          <LocationButton value={spot ?? (me!.lat != null ? { lat: me!.lat, lng: me!.lng! } : null)} onChange={setSpot} />
        </Card>

        <Card>
          <Row label="Price" value={inr(money.price)} />
          <Row label="LabourSathi charge (1%)" value={inr(money.fee)} />
          <Row strong label="Total" value={inr(money.clientTotal)} />
          <p className="text-sm text-ink-2">You pay nothing until {first} accepts. Then {inr(money.advance)} first, and the rest after the work.</p>
        </Card>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        <Button type="submit" size="lg" block disabled={action.busy || !unit}>{action.busy ? "Sending…" : "Send request"}</Button>
      </form>
    </Page>
  );
}
