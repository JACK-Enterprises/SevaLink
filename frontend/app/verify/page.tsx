"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Clock, FileCheck2, Landmark, MapPin, ScanFace, ShieldCheck } from "lucide-react";
import { Page } from "@/components/shell";
import { Button, ButtonLink, Card, Tag, cx } from "@/components/ui";

export default function Verify() {
  return (
    <Suspense>
      <Steps />
    </Suspense>
  );
}

const all = [
  { icon: FileCheck2, title: "Show your ID", text: "Use DigiLocker, the government app for your documents. We keep only the last 4 numbers.", cta: "Connect DigiLocker", both: true },
  { icon: ScanFace, title: "Take a photo of your face", text: "We check that it matches the photo on your ID.", cta: "Open camera", both: true },
  { icon: MapPin, title: "Your address", text: "Taken from your ID, or upload a proof.", cta: "Add address", both: true },
  { icon: Landmark, title: "Where should we send your money?", text: "Your bank account or UPI ID. We send a very small amount first to check the name.", cta: "Add payout details", both: false },
  { icon: ShieldCheck, title: "Police check (recommended)", text: "Earns a badge that clients can filter by.", cta: "Request check", both: false, optional: true },
];

function Steps() {
  const worker = useSearchParams().get("role") === "worker";
  const steps = all.filter((s) => worker || s.both);
  const [done, setDone] = useState<string[]>([]);
  const required = steps.filter((s) => !s.optional);
  const left = required.filter((s) => !done.includes(s.title)).length;
  const next = steps.find((s) => !done.includes(s.title));
  const [submitted, setSubmitted] = useState(false);

  return (
    <Page title="Check who you are" back={worker ? "/login?role=worker" : "/login"}>
      <p className="text-ink-2">
        {worker ? "Clients let you into their homes, so an admin reviews your profile before it appears in search." : "Everyone on SevaLink is verified before booking, to keep workers safe."}
      </p>
      <ol className="space-y-3">
        {steps.map((s) => {
          const ok = done.includes(s.title);
          return (
            <li key={s.title}>
              <Card className={cx("flex gap-3", next === s && "bg-brand-tint")}>
                <span className={cx("grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink", ok ? "bg-forest text-white" : "bg-white")}>
                  {ok ? <Check aria-hidden className="size-5" /> : <s.icon aria-hidden className="size-5" />}
                </span>
                <div className="flex-1">
                  <h2 className="font-bold">{s.title}</h2>
                  <p className="text-sm text-ink-2">{s.text}</p>
                  {ok ? (
                    <p className="mt-2"><Tag tone="good">Done</Tag></p>
                  ) : (
                    <Button size="sm" variant={next === s ? "brand" : "line"} className="mt-3" onClick={() => setDone([...done, s.title])}>{s.cta}</Button>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-ink-2">Demo: buttons mark a step done. No camera, ID or bank service is connected.</p>
      {submitted ? (
        <Card className="flex gap-3 bg-lavender">
          <Clock aria-hidden className="size-6 shrink-0" />
          <div>
            <p className="font-bold">Sent for review</p>
            <p>An admin checks worker profiles before they go live. We will notify you.</p>
            <ButtonLink href="/worker" variant="ink" className="mt-3">See the worker app</ButtonLink>
          </div>
        </Card>
      ) : left > 0 ? (
        <Button size="lg" block disabled>{left} {left === 1 ? "step" : "steps"} left</Button>
      ) : worker ? (
        <Button size="lg" block onClick={() => setSubmitted(true)}>Submit for review</Button>
      ) : (
        <ButtonLink href="/client" size="lg" block>Start booking</ButtonLink>
      )}
    </Page>
  );
}
