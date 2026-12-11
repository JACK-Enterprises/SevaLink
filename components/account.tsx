"use client";

import { useState } from "react";
import { Button, Card, Field, Switch, Verified, Avatar, inputClass, cx } from "./ui";

export function Account({ name, jobOpen }: { name: string; jobOpen: boolean }) {
  const [lang, setLang] = useState("English");
  const [push, setPush] = useState(true);
  const [paused, setPaused] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <Card className="flex items-center gap-3">
        <Avatar name={name} size={56} />
        <div>
          <p className="text-lg font-bold">{name}</p>
          <p className="text-ink-2">+91 ••••• ••210</p>
          <Verified />
        </div>
      </Card>

      <Card className="space-y-4 bg-white">
        <Field label="Language" hint="Hindi and Kannada text is planned; the demo is English only.">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className={inputClass}>
            {["English", "हिन्दी", "ಕನ್ನಡ"].map((l) => <option key={l}>{l}</option>)}
          </select>
        </Field>
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">Job and offer notifications</p>
          <Switch label="Notifications" checked={push} onChange={setPush} />
        </div>
        <Field label="Emergency contact" hint="Gets your live location if you press SOS.">
          <input className={inputClass} placeholder="Mobile number" inputMode="tel" />
        </Field>
      </Card>

      <Card>
        <h2 className="font-bold">Pause or delete account</h2>
        <p className="text-sm text-ink-2">
          {jobOpen ? "Not possible while a job or payment is open. Finish or cancel the job first." : "Deletion asks for a code and waits 30 days. Payment records are kept as the law requires."}
        </p>
        <div className={cx("mt-3 grid grid-cols-2 gap-2")}>
          <Button variant="line" disabled={jobOpen} onClick={() => setPaused(!paused)}>{paused ? "Reactivate" : "Deactivate"}</Button>
          <Button variant="danger" className="whitespace-nowrap !px-2" disabled={jobOpen} onClick={() => setDeleting(true)}>Delete account</Button>
        </div>
        {deleting && !jobOpen && <p role="status" className="mt-2 text-sm font-semibold">Deletion needs a code sent to your phone, then waits 30 days. Not connected in this demo.</p>}
        {paused && <p role="status" className="mt-2 text-sm font-semibold">Your profile is hidden. You can reactivate any time.</p>}
      </Card>
    </>
  );
}
