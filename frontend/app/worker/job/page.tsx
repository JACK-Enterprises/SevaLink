"use client";

import { useState } from "react";
import { CircleCheck, Lock, MessageCircle, Navigation } from "lucide-react";
import { LiveMap } from "@/components/map";
import { OtpInput } from "@/components/otp-input";
import { NextStep } from "@/components/next-step";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, Row } from "@/components/ui";
import { home, workers } from "@/lib/data";
import { inr, split } from "@shared/money";
import { DEMO_OTP, useDemo } from "@/lib/store";

export default function WorkerJob() {
  const demo = useDemo();
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const { stage } = demo;
  const left = 5 - demo.otpTries;

  if (stage === "negotiating" || stage === "locked")
    return (
      <Page title="Active job" back="/worker">
        <Card>
          <p className="text-lg font-bold">{stage === "locked" ? `Price agreed: ${inr(demo.price ?? 0)}` : "No active job yet"}</p>
          <p className="text-ink-2">{stage === "locked" ? "Waiting for the first half to be paid. Do not leave before it shows here." : "Agree a price in chat to start one."}</p>
          <ButtonLink href="/worker/chat" className="mt-3">Open chat</ButtonLink>
        </Card>
      </Page>
    );

  const s = split(demo.price ?? 800);

  return (
    <Page title="Active job" back="/worker">
      <NextStep side="worker" stage={stage} />

      {stage === "advance" && (
        <div className="h-56 overflow-hidden rounded-card border-2 border-ink">
          <LiveMap center={home} pins={[{ id: "me", pos: workers[0].pos, label: "You" }]} route={[workers[0].pos, home]} />
        </div>
      )}

      <Card className="flex items-center gap-3">
        <Avatar name="Priya Nair" />
        <div className="min-w-0 flex-1">
          <p className="font-bold">Priya Nair</p>
          <p className="text-sm text-ink-2">Flat 204, 12th Main, Indiranagar · 0.9 km</p>
        </div>
        <ButtonLink href="/worker/chat" variant="line" aria-label="Chat with client"><MessageCircle aria-hidden className="size-5" /></ButtonLink>
      </Card>

      {stage === "advance" && (
        <div className="space-y-2">
          <ButtonLink variant="line" block target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${home[0]},${home[1]}`}><Navigation aria-hidden className="size-4" /> Directions</ButtonLink>
          <Button size="lg" block onClick={() => demo.setStage("arrived")}>I have arrived</Button>
          <p className="text-center text-sm text-ink-2">We record the time and your location.</p>
        </div>
      )}

      {stage === "arrived" && (
        <div className="space-y-2">
          <Button size="lg" block onClick={() => demo.setStage("workdone")}>Work complete</Button>
          <Button variant="line" block disabled>Add extra work (not built yet)</Button>
        </div>
      )}

      {stage === "workdone" && (
        <Card className="flex gap-3 bg-brand-tint">
          <Lock aria-hidden className="size-6 shrink-0" />
          <p><b>Waiting for final payment of {inr(s.final)}.</b> The code box opens once it is paid. If no problem is raised, money releases after 48 hours.</p>
        </Card>
      )}

      {stage === "finalpaid" && (
        <Card className="bg-white">
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!(await demo.tryOtp(code))) { setWrong(true); setCode(""); }
            }}
          >
            <h2 className="text-xl font-bold">Ask the client for the 6-digit code</h2>
            <OtpInput label="Completion code" value={code} error={wrong && !code} disabled={left <= 0} onChange={(v) => { setCode(v); setWrong(false); }} />
            {left <= 0 ? (
              <p role="alert" className="font-semibold text-bad">Too many wrong tries. The code is blocked and support will help.</p>
            ) : wrong ? (
              <p role="alert" className="font-semibold text-bad">That code is not right. {left} {left === 1 ? "try" : "tries"} left.</p>
            ) : (
              <p className="text-sm text-ink-2">{demo.live ? "The client sees it on their booking screen." : `Demo code: ${DEMO_OTP}`}</p>
            )}
            <Button type="submit" size="lg" block disabled={code.length < 6 || left <= 0}>Finish job and get {inr(s.payout)}</Button>
          </form>
        </Card>
      )}

      {stage === "completed" && (
        <Card className="text-center">
          <CircleCheck aria-hidden className="mx-auto size-14 text-good" />
          <p className="tabular mt-1 text-4xl font-extrabold">{inr(s.payout)}</p>
          <p className="font-semibold">Your money is on the way to your UPI ID</p>
          <ButtonLink href="/worker/earnings" variant="ink" className="mt-3">See earnings</ButtonLink>
        </Card>
      )}

      {stage === "disputed" && (
        <Card className="bg-bad-tint">
          <p className="font-bold text-bad">The client raised a problem.</p>
          <p>Money is frozen until support reviews the chat, photos and location log.</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-bold">Your money</h2>
        <Row label="Agreed price" value={inr(s.price)} />
        <Row label="Small SevaLink charge (1%)" value={`− ${inr(s.fee)}`} />
        <Row strong label="You receive" value={inr(s.payout)} />
      </Card>
    </Page>
  );
}
