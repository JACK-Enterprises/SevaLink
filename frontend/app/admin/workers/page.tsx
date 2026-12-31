"use client";

import { useState } from "react";
import { AdminTitle, Small, Waiting, useAdmin } from "@/components/admin";
import { Photos, photoUrl } from "@/components/photos";
import { Avatar, Card, ErrorNote, Row, Tag, cx, inputClass } from "@/components/ui";
import { inr } from "@shared/money";
import { UNITS, unitLabel, type WorkerStatus, type Unit } from "@shared/types";

type Applicant = {
  id: string; name: string; phone: string; email: string; address: string; city: string; pin: string; photoId: string | null;
  locationVerified: boolean; blocked: boolean; status: WorkerStatus; rejectReason: string; about: string; skills: string;
  years: number; languages: string; emergencyName: string; emergencyPhone: string; payoutHint: string;
  kycName: string; kycLast4: string; kycRef: string | null; idCard: string | null; addressChecked: boolean; skillsChecked: boolean; policeChecked: boolean;
  rates: ({ name: string } & Record<Unit, number | null>)[]; portfolio: string[]; certificates: { id: string; caption: string }[];
};

const tabs: [WorkerStatus, string][] = [["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"], ["draft", "Not finished"]];

export default function Workers() {
  const admin = useAdmin<Applicant[]>("workers");
  const [tab, setTab] = useState<WorkerStatus>("pending");
  const list = admin.data?.filter((w) => w.status === tab);

  return (
    <>
      <AdminTitle title="Worker approvals" />
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={cx("h-10 rounded-full border-2 border-ink px-4 font-bold", tab === id ? "bg-brand" : "bg-white")}>
            {label} ({admin.data?.filter((w) => w.status === id).length ?? 0})
          </button>
        ))}
      </div>
      {!list ? <Waiting error={admin.error} /> : (
        <>
          {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
          {list.length ? list.map((w) => <One key={w.id} w={w} busy={admin.busy} change={admin.change} />) : <Card className="font-semibold">Nobody here.</Card>}
        </>
      )}
    </>
  );
}

function One({ w, busy, change }: { w: Applicant; busy: boolean; change: (body: object) => Promise<boolean> }) {
  const [checks, setChecks] = useState({ addressChecked: w.addressChecked, skillsChecked: w.skillsChecked, policeChecked: w.policeChecked });
  const [reason, setReason] = useState("");
  const [idChecked, setIdChecked] = useState(false);
  const boxes: [keyof typeof checks, string][] = [["addressChecked", "Address checked"], ["skillsChecked", "Skills and experience checked"], ["policeChecked", "Police check seen"]];

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={w.name} photoId={w.photoId} size={64} />
        <div className="min-w-48 flex-1">
          <h2 className="text-xl font-bold">{w.name}</h2>
          <p className="tabular text-ink-2">+91 {w.phone} · {w.email}</p>
        </div>
        {w.blocked && <Tag tone="bad">Blocked</Tag>}
        <Tag tone={w.kycRef ? "good" : "warn"}>{w.kycRef?.startsWith("TEST-") ? "Test e-KYC (not a real check)" : w.kycRef ? "ID checked" : w.idCard ? "ID to check" : "No ID sent"}</Tag>
      </div>
      <div className="grid gap-x-8 md:grid-cols-2">
        <div>
          <Row label="Name on ID" value={w.kycName ? `${w.kycName} · ••••${w.kycLast4}` : "Not given"} />
          <Row label="Address" value={`${w.address}, ${w.city} ${w.pin}`} />
          <Row label="Location from phone" value={w.locationVerified ? "Yes" : "No"} />
          <Row label="Money goes to" value={w.payoutHint || "Not given"} />
          <Row label="Emergency contact" value={w.emergencyPhone ? `${w.emergencyName} ${w.emergencyPhone}` : "Not given"} />
        </div>
        <div>
          <Row label="Skills" value={w.skills || "Not given"} />
          <Row label="Experience" value={`${w.years} years`} />
          <Row label="Languages" value={w.languages || "Not given"} />
          {w.rates.map((r) => <Row key={r.name} label={r.name} value={UNITS.filter((u) => r[u] != null).map((u) => `${inr(r[u]!)} ${unitLabel[u]}`).join(", ")} />)}
        </div>
      </div>
      {w.about && <p>{w.about}</p>}
      {w.idCard && !w.kycRef && (
        <div className="max-w-sm">
          <h3 className="mb-1 font-bold">ID photo (private)</h3>
          <a href={photoUrl(w.idCard)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-control border-2 border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(w.idCard)} alt={`ID sent by ${w.name}`} className="w-full" />
          </a>
          {w.status === "pending" && (
            <label className="mt-2 flex items-center gap-2 font-semibold">
              <input type="checkbox" className="size-5" checked={idChecked} onChange={(e) => setIdChecked(e.target.checked)} /> ID matches the name, photo and last 4 digits
            </label>
          )}
        </div>
      )}
      {w.portfolio.length > 0 && <div className="max-w-md"><Photos photos={w.portfolio.map((id) => ({ id }))} /></div>}

      {w.certificates.length > 0 && (
        <div>
          <h3 className="mb-1 font-bold">Certificates</h3>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {w.certificates.map((c) => <li key={c.id}><a href={photoUrl(c.id)} target="_blank" rel="noreferrer" className="font-semibold underline">{c.caption || "Certificate"}</a></li>)}
          </ul>
        </div>
      )}

      {(w.status === "pending" || w.status === "approved") && (
        <>
          <fieldset className="flex flex-wrap gap-4 border-t border-line pt-3">
            <legend className="sr-only">What you checked</legend>
            {boxes.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 font-semibold">
                <input type="checkbox" className="size-5" checked={checks[key]} onChange={(e) => setChecks({ ...checks, [key]: e.target.checked })} /> {label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-2">
            {w.status === "pending" ? (
              <Small variant="brand" disabled={busy || !(w.kycRef || idChecked)} onClick={() => change({ type: "approve", workerId: w.id, idChecked, ...checks })}>Approve</Small>
            ) : (
              <Small disabled={busy} onClick={() => change({ type: "badges", workerId: w.id, ...checks })}>Save checks</Small>
            )}
            <input aria-label="Reason for rejecting" placeholder="Reason for rejecting" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={cx(inputClass, "h-9 max-w-xs")} />
            <Small variant="danger" disabled={busy || !reason.trim()} onClick={() => change({ type: "reject", workerId: w.id, reason })}>{w.status === "pending" ? "Reject" : "Remove approval"}</Small>
          </div>
        </>
      )}
      {w.status === "rejected" && <p className="font-semibold text-bad">Reason given: {w.rejectReason}</p>}
    </Card>
  );
}
