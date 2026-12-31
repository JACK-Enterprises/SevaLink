"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, FileText, Trash2 } from "lucide-react";
import QRCode from "qrcode";
import { PhotoButton, Photos, asBase64, photoUrl, shrink } from "@/components/photos";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Field, Loading, Tag, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { DAYS } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { iconFor } from "@/lib/look";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";
import { UNITS, unitLabel, type MyWorker, type Unit } from "@shared/types";

export default function ProfilePage() {
  const { data, error, reload } = useLoad<MyWorker>("worker/me");
  const { refresh } = useSession();
  const t = useT();
  if (!data) return <Page title={t("Your profile")} back="/worker">{error ? <ErrorNote>{error}</ErrorNote> : <Loading />}</Page>;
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
  const t = useT();
  const [tone, label, text] = state[w.status];
  const submit = useAction();
  const photo = useAction();
  const editable = w.status === "draft" || w.status === "rejected";

  return (
    <Page title={t("Your profile")} back="/worker">
      <Card className={w.status === "rejected" ? "bg-bad-tint" : "bg-sky"}>
        <Tag tone={tone}>{t(label)}</Tag>
        <p className="mt-2 font-bold">{t(text)}</p>
        {w.rejectReason && <p>{t("Reason: {reason}", { reason: w.rejectReason })}</p>}
        {editable && w.missing.length > 0 && <p className="mt-1 text-sm">{t("Still needed: {items}.", { items: w.missing.map((m) => t(m)).join(", ") })}</p>}
      </Card>

      <Card className="flex items-center gap-3">
        <Avatar name={me!.name} photoId={me!.photoId} size={72} />
        <div className="flex-1">
          <PhotoButton label={t(me!.photoId ? "Change your photo" : "Add your photo")} onPick={([file]) => photo.run(async () => { await api("files", { kind: "photo", data: await shrink(file, 600) }); reload(); })} />
        </div>
      </Card>
      {photo.error && <ErrorNote>{photo.error}</ErrorNote>}

      <Identity w={w} reload={reload} />
      <Details w={w} reload={reload} />
      <Portfolio w={w} reload={reload} />
      <Certificates w={w} reload={reload} />

      {editable && (
        <>
          {submit.error && <ErrorNote>{submit.error}</ErrorNote>}
          <Button size="lg" block disabled={submit.busy || w.missing.length > 0} onClick={() => submit.run(async () => { await api("worker/submit", {}); reload(); })}>
            {w.missing.length === 1 ? t("1 thing still needed") : w.missing.length ? t("{n} things still needed", { n: w.missing.length }) : t("Send for approval")}
          </Button>
        </>
      )}
      {w.status === "approved" && (
        <>
          <VerifyCode id={me!.id} />
          <ButtonLink href="/worker" variant="ink" block>{t("Go online")}</ButtonLink>
        </>
      )}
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
  const t = useT();
  const { mode } = useSession();
  if (w.kycDone || (w.kycSent && !again))
    return (
      <Card className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-good text-white"><Check aria-hidden className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{t(w.kycDone ? "Identity checked" : "ID sent")}</h2>
          <p className="text-sm text-ink-2">{w.kycName} · {t("ID ending {last4}", { last4: w.kycLast4 })}{w.kycDone ? "" : ` · ${t("an admin will check it")}`}</p>
        </div>
        {!w.kycDone && <Button size="sm" variant="line" onClick={() => setAgain(true)}>{t("Change")}</Button>}
      </Card>
    );
  const ready = consent && last4.length === 4 && name.trim().length > 0;
  const testCheck = () =>
    action.run(async () => {
      await api("worker/ekyc", { name, last4, consent });
      reload();
    });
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
        <h2 className="text-lg font-bold">{t("Identity check")}</h2>
        <p className="rounded-control border-2 border-ink bg-brand-tint p-3 text-sm">{t("Only an admin sees this photo, and it is deleted once you are approved. For Aadhaar, use a masked copy that hides the first 8 digits.")}</p>
        <PhotoButton label={t(photo ? "ID photo added. Change it" : "Add a photo of your ID")} onPick={([file]) => action.run(async () => setPhoto(await shrink(file, 1200)))} />
        <Field label={t("Name as written on your ID")}><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t("Last 4 digits only")}><input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} className={inputClass} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} /></Field>
        <label className="flex items-start gap-3 text-sm font-semibold">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
          {t("I agree that LabourSathi may check my identity.")}
        </label>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        <Button type="submit" block disabled={action.busy || !ready || !photo}>{t("Send my ID")}</Button>
        {!mode.live && (
          <div className="border-t border-line pt-3">
            <Button variant="line" block disabled={action.busy || !ready} onClick={testCheck}>{t("Try test e-KYC")}</Button>
            <p className="mt-1 text-sm text-ink-2">{t("A practice check for testing. It does not contact UIDAI and is turned off in the live app.")}</p>
          </div>
        )}
      </form>
    </Card>
  );
}

type Prices = Record<string, Record<Unit, string>>;

function Details({ w, reload }: { w: MyWorker; reload: () => void }) {
  const { categories } = useSession();
  const t = useT();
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
        <h2 className="text-lg font-bold">{t("About your work")}</h2>
        <Field label={t("Short introduction")}><textarea rows={3} maxLength={500} value={f.about} onChange={(e) => set("about", e.target.value)} className={cx(inputClass, "h-auto py-2")} /></Field>
        <Field label={t("Skills and specialities")}><input maxLength={200} placeholder={t("Wiring, fans, inverters")} {...input("skills")} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("Years of experience")}><input inputMode="numeric" maxLength={2} {...input("years", true)} /></Field>
          <Field label={t("Languages you speak")}><input maxLength={100} placeholder="Telugu, English" {...input("languages")} /></Field>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">{t("Services and prices")}</h2>
        <p className="text-sm text-ink-2">{t("Pick all you do. Fill at least one price for each.")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((c) => {
            const Icon = iconFor(c.icon);
            return (
              <button key={c.id} type="button" aria-pressed={!!prices[c.id]} onClick={() => toggle(c.id)}
                className={cx("flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 font-bold", prices[c.id] ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
                <Icon aria-hidden className="size-4" /> {t(c.name)}
              </button>
            );
          })}
        </div>
        {categories.filter((c) => prices[c.id]).map((c) => {
          const limits = { hourly: [c.minHourly, c.maxHourly], daily: [c.minDaily, c.maxDaily], fixed: [c.minFixed, c.maxFixed] };
          return (
            <fieldset key={c.id} className="mt-4 grid gap-2 border-t border-line pt-3 sm:grid-cols-3">
              <legend className="mb-1 font-bold">{t(c.name)}</legend>
              {UNITS.map((u) => (
                <Field key={u} label={`₹ ${t(unitLabel[u])}`} hint={t("{a} to {b}", { a: inr(limits[u][0]), b: inr(limits[u][1]) })}>
                  <input inputMode="numeric" className={inputClass} value={prices[c.id][u]}
                    onChange={(e) => { setSaved(false); setPrices((p) => ({ ...p, [c.id]: { ...p[c.id], [u]: e.target.value.replace(/\D/g, "") } })); }} />
                </Field>
              ))}
            </fieldset>
          );
        })}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("When and where")}</h2>
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">{t("Working days")}</legend>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => { setSaved(false); setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i]); }}
                className={cx("h-11 min-w-14 rounded-full border-2 border-ink px-3 font-bold", days.includes(i) ? "bg-brand" : "bg-white")}>{t(d)}</button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("Start")}><input type="time" required {...input("start")} /></Field>
          <Field label={t("End")}><input type="time" required {...input("end")} /></Field>
        </div>
        <Field label={t("Service area: {km} km", { km: f.radiusKm })}>
          <input type="range" min={1} max={50} value={f.radiusKm} onChange={(e) => set("radiusKm", e.target.value)} className="w-full" />
        </Field>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("Where to send your money")}</h2>
        {w.payoutHint && <p className="font-semibold">{t("Saved: {value}", { value: w.payoutHint })}</p>}
        <div className="grid grid-cols-2 gap-2">
          {[["upi", "UPI ID"], ["bank", "Bank account"]].map(([id, label]) => (
            <label key={id} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 border-ink font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", f.payoutKind === id ? "bg-brand" : "bg-white")}>
              <input type="radio" name="payout" className="sr-only" checked={f.payoutKind === id} onChange={() => set("payoutKind", id)} />
              {t(label)}
            </label>
          ))}
        </div>
        {f.payoutKind === "upi" ? (
          <Field label={t(w.payoutHint ? "New UPI ID (leave empty to keep)" : "UPI ID")}><input placeholder="name@bank" autoCapitalize="none" {...input("upi")} /></Field>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t("Account number")}><input inputMode="numeric" maxLength={18} {...input("account", true)} /></Field>
            <Field label={t("IFSC code")}><input maxLength={11} autoCapitalize="characters" {...input("ifsc")} /></Field>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("Emergency contact")}</h2>
        <Field label={t("Their name")}><input maxLength={60} {...input("emergencyName")} /></Field>
        <Field label={t("Their mobile number")}><input inputMode="numeric" maxLength={10} {...input("emergencyPhone", true)} /></Field>
      </Card>

      {action.error && <ErrorNote>{action.error}</ErrorNote>}
      <Button type="submit" variant={saved ? "line" : "ink"} size="lg" block disabled={action.busy}>{t(saved ? "Saved" : "Save details")}</Button>
    </form>
  );
}

function Portfolio({ w, reload }: { w: MyWorker; reload: () => void }) {
  const [caption, setCaption] = useState("");
  const action = useAction();
  const t = useT();
  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-bold">{t("Photos of your work")}</h2>
      {w.portfolio.length > 0 && (
        <>
          <Photos photos={w.portfolio} />
          <ul className="flex flex-wrap gap-2">
            {w.portfolio.map((p, i) => (
              <li key={p.id}>
                <Button size="sm" variant="line" disabled={action.busy} onClick={() => action.run(async () => { await api("files/remove", { id: p.id }); reload(); })}>
                  <Trash2 aria-hidden className="size-4" /> {t("Remove {what}", { what: p.caption || t("Photo {n}", { n: i + 1 }) })}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Field label={t("What is in the next photo? (optional)")}><input maxLength={80} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputClass} /></Field>
      <PhotoButton label={t("Add a work photo")} onPick={([file]) => action.run(async () => { await api("files", { kind: "portfolio", caption, data: await shrink(file) }); setCaption(""); reload(); })} />
      {action.error && <ErrorNote>{action.error}</ErrorNote>}
    </Card>
  );
}

function Certificates({ w, reload }: { w: MyWorker; reload: () => void }) {
  const action = useAction();
  const t = useT();
  const add = (file: File) =>
    action.run(async () => {
      const pdf = file.type === "application/pdf";
      if (file.size > 5 * 1024 * 1024) throw new Error("That file is bigger than 5 MB.");
      if (!pdf && !/^image\/(jpeg|png)$/.test(file.type)) throw new Error("Use a PDF, JPG or PNG file.");
      await api("files", { kind: "certificate", caption: file.name.slice(0, 80), data: await asBase64(file) });
      reload();
    });
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="text-lg font-bold">{t("Certificates (optional)")}</h2>
        <p className="text-sm text-ink-2">{t("PDF or JPG/PNG, up to 5 MB each, 3 at most. Only you and the admin can see them.")}</p>
      </div>
      {w.certificates.length > 0 && (
        <ul className="space-y-2">
          {w.certificates.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-control border-2 border-ink p-2">
              <a href={photoUrl(c.id)} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-2 font-bold underline">
                <FileText aria-hidden className="size-5 shrink-0" />
                <span className="truncate">{c.caption || t("Certificate")}</span>
              </a>
              <Button size="sm" variant="line" disabled={action.busy} onClick={() => action.run(async () => { await api("files/remove", { id: c.id }); reload(); })}>
                <Trash2 aria-hidden className="size-4" /> <span className="sr-only">{t("Remove {what}", { what: c.caption })}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {w.certificates.length < 3 && <PhotoButton label={t("Add a certificate")} accept="application/pdf,image/jpeg,image/png" onPick={([file]) => add(file)} />}
      {action.error && <ErrorNote>{action.error}</ErrorNote>}
    </Card>
  );
}

/** The worker shows this to a customer, who scans it to see that LabourSathi has approved them. */
function VerifyCode({ id }: { id: string }) {
  const t = useT();
  const [qr, setQr] = useState({ src: "", href: "" });
  useEffect(() => {
    const href = `${location.origin}/verify?id=${encodeURIComponent(id)}`;
    QRCode.toDataURL(href, { width: 480, margin: 2, color: { dark: "#0b1a5c" } }).then((src) => setQr({ src, href }));
  }, [id]);
  return (
    <Card className="text-center">
      <h2 className="text-lg font-bold">{t("Your verification QR code")}</h2>
      <p className="text-sm text-ink-2">{t("Customers can scan it to check that you are a verified worker.")}</p>
      {qr.src && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr.src} alt={t("QR code for your public verification page")} className="mx-auto my-3 size-52 rounded-control border-2 border-ink" />
          <Link href={qr.href} className="font-bold underline">{t("Open the verification page")}</Link>
        </>
      )}
    </Card>
  );
}
