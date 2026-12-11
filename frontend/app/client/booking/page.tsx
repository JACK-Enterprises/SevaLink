"use client";

import { useState } from "react";
import { MessageCircle, Share2, Siren, Star } from "lucide-react";
import { LiveMap } from "@/components/map";
import { NextStep } from "@/components/next-step";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, Rating, Row, Tag, cx, inputClass } from "@/components/ui";
import { home, workers } from "@/lib/data";
import { inr, split } from "@shared/money";
import { useDemo } from "@/lib/store";

const w = workers[0];

export default function Booking() {
  const demo = useDemo();
  const { stage } = demo;

  if (stage === "negotiating")
    return (
      <Page title="Booking" back="/client">
        <Card>
          <p className="text-lg font-bold">No price agreed yet.</p>
          <p className="text-ink-2">Agree on a price in chat first. You pay nothing before that.</p>
          <ButtonLink href="/client/chat" className="mt-3">Open chat with {w.name.split(" ")[0]}</ButtonLink>
        </Card>
      </Page>
    );

  const s = split(demo.price ?? 800);
  const hasOtp = stage === "advance" || stage === "arrived" || stage === "workdone" || stage === "finalpaid";

  return (
    <Page title="Your booking" back="/client" action={<Tag tone={stage === "completed" ? "good" : stage === "disputed" ? "bad" : "warn"}>Job SL-2041</Tag>}>
      <NextStep side="client" stage={stage} />

      {(stage === "advance" || stage === "arrived") && (
        <div className="h-52 overflow-hidden rounded-card border-2 border-ink">
          <LiveMap center={home} pins={[{ id: w.id, pos: w.pos, label: stage === "arrived" ? "Here" : `${w.etaMin} min` }]} route={[w.pos, home]} />
        </div>
      )}

      <Card className="flex items-center gap-3">
        <Avatar name={w.name} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{w.name}</p>
          <Rating value={w.rating} jobs={w.jobs} />
          <p className="text-sm text-ink-2">Fan and switchboard · today 4 pm</p>
        </div>
        <ButtonLink href="/client/chat" variant="line" aria-label="Chat with worker"><MessageCircle aria-hidden className="size-5" /></ButtonLink>
      </Card>

      {stage === "locked" && (
        <Pay label="Pay the first half" amount={s.advance} note="Your money is kept safe until the job is done. Your 6-number code appears after this." onPaid={() => demo.setStage("advance")} />
      )}

      {hasOtp && demo.otp && <Otp code={demo.otp} stage={stage} />}

      {stage === "workdone" && (
        <Pay label="Pay the second half" amount={s.final} note="Pay only after you have checked the work." onPaid={() => demo.setStage("finalpaid")} />
      )}

      {stage === "completed" && <Review name={w.name} onSend={demo.review} />}
      {stage === "disputed" && (
        <Card className="bg-bad-tint">
          <p className="font-bold text-bad">Problem raised. Money is frozen.</p>
          <p>A support agent reviews the chat, photos and location log, then decides on a full, partial or no refund.</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-bold">What you pay</h2>
        <Row label="Agreed price" value={inr(s.price)} />
        <Row label="Small SevaLink charge (1%)" value={inr(s.fee)} />
        <Row label="First half" value={`${inr(s.advance)} · ${stage === "locked" ? "due now" : "paid"}`} />
        <Row label="Second half" value={`${inr(s.final)} · ${stage === "finalpaid" || stage === "completed" ? "paid" : "after work"}`} />
        <Row strong label="Total" value={inr(s.clientTotal)} />
      </Card>

      {stage !== "completed" && stage !== "locked" && stage !== "disputed" && <Safety onDispute={() => demo.setStage("disputed")} />}
      {stage === "locked" && <p className="text-sm text-ink-2">Cancel before the worker leaves to get your first half back. The small charge is not returned.</p>}
      {(stage === "completed" || stage === "disputed") && <Button variant="line" block onClick={demo.reset}>Restart demo job</Button>}
    </Page>
  );
}

function Otp({ code, stage }: { code: string; stage: string }) {
  const ready = stage === "finalpaid";
  return (
    <section aria-label="Completion code" className="on-dark rounded-card border-2 border-ink bg-cobalt-deep p-5 text-center text-white">
      <h2 className="text-lg font-extrabold text-brand">{ready ? "Happy with the work? Tell them this code" : "Your completion code"}</h2>
      <p className="my-3 flex justify-center gap-1.5">
        <span className="sr-only">{code.split("").join(" ")}</span>
        {code.split("").map((d, i) => (
          <span key={i} aria-hidden className="otp-digit tabular grid h-16 w-12 place-items-center rounded-lg border-2 border-ink bg-white text-4xl font-extrabold text-ink" style={{ animationDelay: `${i * 60}ms` }}>{d}</span>
        ))}
      </p>
      <p className="font-medium">{ready ? "This releases the payment. Share it only when the job is finished." : "Keep it to yourself until the work is finished and checked."}</p>
    </section>
  );
}

function Pay({ label, amount, note, onPaid }: { label: string; amount: number; note: string; onPaid: () => void }) {
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState("UPI");
  return (
    <Card className="bg-brand-tint">
      <h2 className="text-lg font-bold">{label}</h2>
      <p className="tabular text-4xl font-extrabold">{inr(amount)}</p>
      <p className="text-ink-2">{note}</p>
      <fieldset className="my-3 grid grid-cols-3 gap-2">
        <legend className="sr-only">Payment method</legend>
        {["UPI", "Card", "Net banking"].map((m) => (
          <label key={m} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 border-ink text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", method === m ? "bg-ink text-white" : "bg-white")}>
            <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
            {m}
          </label>
        ))}
      </fieldset>
      <Button size="lg" block disabled={busy} onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); onPaid(); }, 900); }}>
        {busy ? "Confirming payment…" : `Pay ${inr(amount)} with ${method}`}
      </Button>
      <p className="mt-2 text-center text-sm text-ink-2">Demo: no money moves.</p>
    </Card>
  );
}

function Safety({ onDispute }: { onDispute: () => void }) {
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="line" onClick={() => setNote("Trip link ready: your contacts can follow this job until it ends. Sharing is not connected in this demo.")}>
          <Share2 aria-hidden className="size-4" /> Share job
        </Button>
        <Button variant="danger" onClick={() => setNote("SOS would alert your emergency contacts with your live location. In danger now? Call 112.")}>
          <Siren aria-hidden className="size-4" /> SOS
        </Button>
      </div>
      {note && <p role="status" className="rounded-control border-2 border-ink bg-white p-3 text-sm font-semibold">{note}</p>}
      {asking ? (
        <Card>
          <p className="font-bold">Hold the money and ask SevaLink to check?</p>
          <label className="mt-2 block">
            <span className="sr-only">What went wrong</span>
            <textarea rows={3} placeholder="What went wrong?" className={cx(inputClass, "h-auto py-2")} />
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="line" onClick={() => setAsking(false)}>Keep job going</Button>
            <Button variant="ink" onClick={onDispute}>Report problem</Button>
          </div>
        </Card>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className="block w-full py-2 text-center font-semibold underline underline-offset-4">Something is wrong with this job</button>
      )}
    </div>
  );
}

function Review({ name, onSend }: { name: string; onSend: (stars: number, comment: string) => void }) {
  const [stars, setStars] = useState(0);
  const [sent, setSent] = useState(false);
  const [comment, setComment] = useState("");
  if (sent)
    return <Card className="bg-good-tint font-bold text-good">Thanks. Your {stars}-star review is saved.</Card>;
  return (
    <Card>
      <h2 className="text-xl font-bold">Job completed. Rate {name.split(" ")[0]}</h2>
      <div role="radiogroup" aria-label="Rating" className="my-2 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} stars`} onClick={() => setStars(n)} className="grid size-12 place-items-center rounded-full">
            <Star aria-hidden className={cx("size-9", n <= stars ? "fill-mustard text-ink" : "text-ink")} />
          </button>
        ))}
      </div>
      <textarea aria-label="Comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well?" className={cx(inputClass, "h-auto py-2")} />
      <Button block className="mt-3" disabled={!stars} onClick={() => { onSend(stars, comment); setSent(true); }}>Submit review</Button>
    </Card>
  );
}
