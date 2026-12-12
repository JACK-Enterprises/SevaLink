"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { PhotoButton, Photos, shrink } from "@/components/photos";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Field, Loading, Tag, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { DAYS } from "@/lib/format";
import { iconFor } from "@/lib/look";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";
import { UNITS, unitLabel, type MyWorker, type Unit } from "@shared/types";

export default function ProfilePage() {
  const { data, error, reload } = useLoad<MyWorker>("worker/me");
  const { refresh } = useSession();
  if (!data) return <Page title="Your profile" back="/worker">{error ? <ErrorNote>{error}</ErrorNote> : <Loading />}</Page>;
  return <Profile w={data} reload={() => { reload(); refresh(); }} />;
}

const state = {
  draft: ["warn", "Not sent yet", "Fill everything below, then send it for approval."],
  pending: ["warn", "Being checked", "An admin is looking at your details."],
  approved: ["good", "Approved", "Customers can find and book you."],
  rejected: ["bad", "Not approved", "Correct your details and send them again."],
} as const;

function Profile({ w, reload }: { w: MyWorker; reload: () => void }) {
  const { me } = useSession();
  const [tone, label, text] = state[w.status];
  const submit = useAction();
  const photo = useAction();
  const editable = w.status === "draft" || w.status === "rejected";

  return (
    <Page title="Your profile" back="/worker">
      <Card className={w.status === "rejected" ? "bg-bad-tint" : "bg-lavender"}>
        <Tag tone={tone}>{label}</Tag>
        <p className="mt-2 font-bold">{text}</p>
        {w.rejectReason && <p>Reason: {w.rejectReason}</p>}
        {editable && w.missing.length > 0 && <p className="mt-1 text-sm">Still needed: {w.missing.join(", ")}.</p>}
      </Card>

      <Card className="flex items-center gap-3">
        <Avatar name={me!.name} photoId={me!.photoId} size={72} />
        <div className="flex-1">
          <PhotoButton label={me!.photoId ? "Change your photo" : "Add your photo"} onPick={([file]) => photo.run(async () => { await api("files", { kind: "photo", data: await shrink(file, 600) }); reload(); })} />
        </div>
      </Card>
      {photo.error && <ErrorNote>{photo.error}</ErrorNote>}

      <Identity w={w} reload={reload} />
      <Details w={w} reload={reload} />
      <Portfolio w={w} reload={reload} />

      {editable && (
        <>
          {submit.error && <ErrorNote>{submit.error}</ErrorNote>}
          <Button size="lg" block disabled={submit.busy || w.missing.length > 0} onClick={() => submit.run(async () => { await api("worker/submit", {}); reload(); })}>
            {w.missing.length ? `${w.missing.length} ${w.missing.length === 1 ? "thing" : "things"} still needed` : "Send for approval"}
          </Button>
        </>
      )}
      {w.status === "approved" && <ButtonLink href="/worker" variant="ink" block>Go online</ButtonLink>}
    </Page>
  );
}

function Identity({ w, reload }: { w: MyWorker; reload: () => void }) {
  const [name, setName] = useState("");
  const [last4, setLast4] = useState("");
  const [consent, setConsent] = useState(false);
  const [photo, setPhoto] = useState("");
  const [again, setAgain] = useState(false);
  const action = useAction();
  if (w.kycDone || (w.kycSent && !again))
    return (
      <Card className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-forest text-white"><Check aria-hidden className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{w.kycDone ? "Identity checked" : "ID sent"}</h2>
          <p className="text-sm text-ink-2">{w.kycName} · ID ending {w.kycLast4}{w.kycDone ? "" : " · an admin will check it"}</p>
        </div>
        {!w.kycDone && <Button size="sm" variant="line" onClick={() => setAgain(true)}>Change</Button>}
      </Card>
    );
  const send = () =>
    action.run(async () => {
      await api("files", { kind: "idcard", data: photo });
      await api("worker/kyc", { name, last4, consent });
      setAgain(false);
      reload();
    });
  return (
    <Card>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <h2 className="text-lg font-bold">Identity check</h2>
        <p className="rounded-control border-2 border-ink bg-brand-tint p-3 text-sm">Only an admin sees this photo, and it is deleted once you are approved. For Aadhaar, use a masked copy that hides the first 8 digits.</p>
        <PhotoButton label={photo ? "ID photo added. Change it" : "Add a photo of your ID"} onPick={([file]) => action.run(async () => setPhoto(await shrink(file, 1200)))} />
        <Field label="Name as written on your ID"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Last 4 digits only"><input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} className={inputClass} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} /></Field>
        <label className="flex items-start gap-3 text-sm font-semibold">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
          I agree that LabourSathi may check my identity.
        </label>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        <Button type="submit" block disabled={action.busy || !consent || last4.length < 4 || !photo}>Send my ID</Button>
      </form>
    </Card>
  );
}

type Prices = Record<string, Record<Unit, string>>;

function Details({ w, reload }: { w: MyWorker; reload: () => void }) {
  const { categories } = useSession();
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const [f, setF] = useState({
    about: w.about, skills: w.skills, languages: w.languages, years: String(w.years), radiusKm: String(w.radiusKm), start: w.start, end: w.end,
    emergencyName: w.emergencyName, emergencyPhone: w.emergencyPhone, payoutKind: w.payoutKind ?? "upi", upi: "", account: "", ifsc: "",
  });
  const [days, setDays] = useState(w.days);
  const [prices, setPrices] = useState<Prices>(() =>
    Object.fromEntries(w.rates.map((r) => [r.categoryId, { hourly: String(r.hourly ?? ""), daily: String(r.daily ?? ""), fixed: String(r.fixed ?? "") }])));

  const set = (key: keyof typeof f, value: string) => {
    setSaved(false);
    setF((x) => ({ ...x, [key]: value }));
  };
  const input = (key: keyof typeof f, digits = false) => ({
    value: f[key], className: inputClass,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, digits ? e.target.value.replace(/\D/g, "") : e.target.value),
  });
  const toggle = (id: string) => {
    setSaved(false);
    setPrices((p) => {
      const next = { ...p };
      if (next[id]) delete next[id];
      else next[id] = { hourly: "", daily: "", fixed: "" };
      return next;
    });
  };

  const save = async () => {
    const rates = Object.entries(prices).map(([categoryId, p]) => ({ categoryId, ...p }));
    if (await action.run(() => api("worker/me", { ...f, days, rates }))) {
      setSaved(true);
      setF((x) => ({ ...x, upi: "", account: "", ifsc: "" }));
      reload();
    }
  };

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">About your work</h2>
        <Field label="Short introduction"><textarea rows={3} maxLength={500} value={f.about} onChange={(e) => set("about", e.target.value)} className={cx(inputClass, "h-auto py-2")} /></Field>
        <Field label="Skills and specialities"><input maxLength={200} placeholder="Wiring, fans, inverters" {...input("skills")} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Years of experience"><input inputMode="numeric" maxLength={2} {...input("years", true)} /></Field>
          <Field label="Languages you speak"><input maxLength={100} placeholder="Tamil, English" {...input("languages")} /></Field>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Services and prices</h2>
        <p className="text-sm text-ink-2">Pick all you do. Fill at least one price for each.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((c) => {
            const Icon = iconFor(c.icon);
            return (
              <button key={c.id} type="button" aria-pressed={!!prices[c.id]} onClick={() => toggle(c.id)}
                className={cx("flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 font-bold", prices[c.id] ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
                <Icon aria-hidden className="size-4" /> {c.name}
              </button>
            );
          })}
        </div>
        {categories.filter((c) => prices[c.id]).map((c) => {
          const limits = { hourly: [c.minHourly, c.maxHourly], daily: [c.minDaily, c.maxDaily], fixed: [c.minFixed, c.maxFixed] };
          return (
            <fieldset key={c.id} className="mt-4 grid gap-2 border-t border-line pt-3 sm:grid-cols-3">
              <legend className="mb-1 font-bold">{c.name}</legend>
              {UNITS.map((u) => (
                <Field key={u} label={`₹ ${unitLabel[u]}`} hint={`${inr(limits[u][0])} to ${inr(limits[u][1])}`}>
                  <input inputMode="numeric" className={inputClass} value={prices[c.id][u]}
                    onChange={(e) => { setSaved(false); setPrices((p) => ({ ...p, [c.id]: { ...p[c.id], [u]: e.target.value.replace(/\D/g, "") } })); }} />
                </Field>
              ))}
            </fieldset>
          );
        })}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">When and where</h2>
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">Working days</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => { setSaved(false); setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i]); }}
                className={cx("h-11 min-w-14 rounded-full border-2 border-ink px-3 font-bold", days.includes(i) ? "bg-brand" : "bg-white")}>{d}</button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start"><input type="time" required {...input("start")} /></Field>
          <Field label="End"><input type="time" required {...input("end")} /></Field>
        </div>
        <Field label={`Service area: ${f.radiusKm} km`}>
          <input type="range" min={1} max={50} value={f.radiusKm} onChange={(e) => set("radiusKm", e.target.value)} className="w-full" />
        </Field>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Where to send your money</h2>
        {w.payoutHint && <p className="font-semibold">Saved: {w.payoutHint}</p>}
        <div className="grid grid-cols-2 gap-2">
          {[["upi", "UPI ID"], ["bank", "Bank account"]].map(([id, label]) => (
            <label key={id} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 border-ink font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", f.payoutKind === id ? "bg-brand" : "bg-white")}>
              <input type="radio" name="payout" className="sr-only" checked={f.payoutKind === id} onChange={() => set("payoutKind", id)} />
              {label}
            </label>
          ))}
        </div>
        {f.payoutKind === "upi" ? (
          <Field label={w.payoutHint ? "New UPI ID (leave empty to keep)" : "UPI ID"}><input placeholder="name@bank" autoCapitalize="none" {...input("upi")} /></Field>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Account number"><input inputMode="numeric" maxLength={18} {...input("account", true)} /></Field>
            <Field label="IFSC code"><input maxLength={11} autoCapitalize="characters" {...input("ifsc")} /></Field>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Emergency contact</h2>
        <Field label="Their name"><input maxLength={60} {...input("emergencyName")} /></Field>
        <Field label="Their mobile number"><input inputMode="numeric" maxLength={10} {...input("emergencyPhone", true)} /></Field>
      </Card>

      {action.error && <ErrorNote>{action.error}</ErrorNote>}
      <Button type="submit" variant={saved ? "line" : "ink"} size="lg" block disabled={action.busy}>{saved ? "Saved" : "Save details"}</Button>
    </form>
  );
}

function Portfolio({ w, reload }: { w: MyWorker; reload: () => void }) {
  const [caption, setCaption] = useState("");
  const action = useAction();
  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-bold">Photos of your work</h2>
      {w.portfolio.length > 0 && (
        <>
          <Photos photos={w.portfolio} />
          <ul className="flex flex-wrap gap-2">
            {w.portfolio.map((p, i) => (
              <li key={p.id}>
                <Button size="sm" variant="line" disabled={action.busy} onClick={() => action.run(async () => { await api("files/remove", { id: p.id }); reload(); })}>
                  <Trash2 aria-hidden className="size-4" /> Remove {p.caption || `photo ${i + 1}`}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Field label="What is in the next photo? (optional)"><input maxLength={80} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputClass} /></Field>
      <PhotoButton label="Add a work photo" onPick={([file]) => action.run(async () => { await api("files", { kind: "portfolio", caption, data: await shrink(file) }); setCaption(""); reload(); })} />
      {action.error && <ErrorNote>{action.error}</ErrorNote>}
    </Card>
  );
}
