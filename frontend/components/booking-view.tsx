"use client";

// One booking, seen by the customer or the worker. The server decides what is allowed.
import { useState } from "react";
import { Lock, Navigation, SendHorizontal, Star } from "lucide-react";
import { api, useAction, useLoad } from "@/lib/api";
import { when } from "@/lib/format";
import { inr, split } from "@shared/money";
import { LEAK, PAY_METHODS, stageLabel, unitLabel, type Booking, type ChatItem, type Side } from "@shared/types";
import { ShareLocation } from "./live-location";
import { about } from "./location";
import { LiveMap } from "./map";
import { OtpInput } from "./otp-input";
import { Photos } from "./photos";
import { Page } from "./shell";
import { StatusGuide } from "./status-guide";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Loading, Rating, Row, Tag, cx, inputClass, stageTone } from "./ui";

type Act = (action: object) => Promise<boolean>;

/** Straight-line distance, in words. */
function away(a: [number, number], b: [number, number]) {
  const km = Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180)) * 111;
  return about(Math.round(km * 1000 / 50) * 50);
}

export function BookingView({ id, side }: { id: string; side: Side }) {
  const load = useLoad<Booking>(`booking?id=${encodeURIComponent(id)}`, 3000);
  const action = useAction();
  const [wrong, setWrong] = useState(false);
  const back = side === "customer" ? "/customer/bookings" : "/worker/jobs";
  const b = load.data;

  if (!b) return <Page title="Booking" back={back}>{load.error ? <ErrorNote>{load.error}</ErrorNote> : <Loading />}</Page>;

  const act: Act = (a) =>
    action.run(async () => {
      const res = await api<{ ok: boolean; booking: Booking }>("booking", { id, action: a });
      load.setData(res.booking);
      setWrong(!res.ok);
    });

  const price = b.price ?? [...b.chat].reverse().find((m) => m.amount != null)?.amount ?? b.listedPrice;
  const money = split(price);
  const paidOne = ["advance", "arrived", "workdone", "finalpaid", "completed"].includes(b.state);
  const paidTwo = ["finalpaid", "completed"].includes(b.state);
  const agreed = b.price != null && !["negotiating", "rejected"].includes(b.state);

  return (
    <Page title={`Booking ${b.id}`} back={back}>
      {load.error && <ErrorNote>{load.error}</ErrorNote>}
      <StatusGuide side={side} stage={b.state} name={b.other.name} />
      {b.note && <Card className="font-semibold">{b.note}</Card>}
      {action.error && <ErrorNote>{action.error}</ErrorNote>}

      <Card>
        <div className="flex items-center gap-3">
          <Avatar name={b.other.name} photoId={b.other.photoId} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{b.other.name}</p>
            <Rating value={b.other.rating} count={b.other.reviews} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Tag tone={stageTone(b.state)}>{stageLabel[b.state]}</Tag>
          {b.emergency && <Tag tone="bad">Emergency</Tag>}
        </div>
        <div className="mt-3 border-t border-line pt-2">
          <Row label="Work" value={b.categoryName} />
          <Row label={b.kind === "instant" ? "Asked for now" : "Booked for"} value={when(b.when)} />
          <Row label="Charged" value={b.unit === "fixed" ? "Per job" : `${b.units} ${b.unit === "hourly" ? "hours" : "days"}`} />
        </div>
        <p className="mt-2">{b.details}</p>
        <p className="mt-2 text-sm text-ink-2">{b.address}</p>
        {b.photos.length > 0 && <div className="mt-3"><Photos photos={b.photos} /></div>}
        {side === "worker" && b.pos && agreed && ["locked", "advance", "arrived"].includes(b.state) && (
          <ButtonLink variant="line" block className="mt-3" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${b.pos[0]},${b.pos[1]}`}>
            <Navigation aria-hidden className="size-4" /> Directions
          </ButtonLink>
        )}
      </Card>

      {b.pos && ["advance", "arrived"].includes(b.state) && (
        <div>
          <div className="relative z-0 h-52 overflow-hidden rounded-card border-2 border-ink">
            <LiveMap center={b.pos} pins={[]} label="Job address" mover={b.mover ? { pos: b.mover, label: b.other.name.split(" ")[0] } : null} />
          </div>
          {b.mover && <p role="status" className="mt-1 text-sm font-semibold">{b.other.name.split(" ")[0]} is about {away(b.mover, b.pos)} away.</p>}
        </div>
      )}

      {b.state === "negotiating" && <PriceTalk b={b} side={side} act={act} busy={action.busy} />}

      {side === "customer" && (b.state === "locked" || b.state === "workdone") && (
        <Pay first={b.state === "locked"} amount={b.state === "locked" ? money.advance : money.final} busy={action.busy} onPay={(method) => act({ type: "pay", method })} />
      )}

      {side === "customer" && b.otp && <Code code={b.otp} ready={b.state === "finalpaid"} />}

      {side === "worker" && b.state === "advance" && <ShareLocation send={act} />}
      {side === "worker" && b.state === "advance" && <Button size="lg" block disabled={action.busy} onClick={() => act({ type: "arrived" })}>I have arrived</Button>}
      {side === "worker" && b.state === "arrived" && <Button size="lg" block disabled={action.busy} onClick={() => act({ type: "workdone" })}>Work complete</Button>}
      {side === "worker" && b.state === "workdone" && (
        <Card className="flex gap-3 bg-brand-tint">
          <Lock aria-hidden className="size-6 shrink-0" />
          <p><b>Waiting for the second payment of {inr(money.final)}.</b> The code box opens once it is paid.</p>
        </Card>
      )}
      {side === "worker" && b.state === "finalpaid" && <CodeEntry tries={b.otpTries} wrong={wrong} busy={action.busy} payout={money.payout} onSend={(code) => act({ type: "code", code })} />}

      {b.refund && (
        <Card className="bg-brand-tint">
          <Row strong label={side === "customer" ? "Your refund" : "Refund to customer"} value={inr(b.refund.amount)} />
          <p className="text-sm">{b.refund.status === "processed" ? "Processed." : "Being processed."}</p>
        </Card>
      )}

      {b.problem && (
        <Card className={b.problem.status === "open" ? "bg-bad-tint" : "bg-good-tint"}>
          <p className="font-bold">{b.problem.status === "open" ? "Problem reported. Support is checking." : "Support has replied"}</p>
          <p>{b.problem.resolution || b.problem.reason}</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-bold">{agreed ? "Money" : "If this price is agreed"}</h2>
        <Row label={agreed ? "Agreed price" : `Listed price (${unitLabel[b.unit]})`} value={inr(agreed ? price : b.listedPrice)} />
        {side === "customer" ? (
          <>
            <Row label="LabourSathi charge (1%)" value={inr(money.fee)} />
            <Row label="First half" value={`${inr(money.advance)}${paidOne ? " · paid" : ""}`} />
            <Row label="Second half" value={`${inr(money.final)}${paidTwo ? " · paid" : ""}`} />
            <Row strong label="Total" value={inr(money.clientTotal)} />
          </>
        ) : (
          <>
            <Row label="LabourSathi charge (1%)" value={`− ${inr(money.fee)}`} />
            <Row strong label="You receive" value={inr(money.payout)} />
          </>
        )}
      </Card>

      {b.state === "completed" && !b.reviewed && <ReviewForm name={b.other.name} busy={action.busy} onSend={(stars, comment) => act({ type: "review", stars, comment })} />}
      {b.state === "completed" && b.reviewed && <Card className="bg-good-tint font-bold text-good">Thank you. Your rating is saved.</Card>}

      {!["rejected", "cancelled"].includes(b.state) && <Chat b={b} side={side} act={act} />}

      <Trouble b={b} side={side} act={act} />
    </Page>
  );
}

function PriceTalk({ b, side, act, busy }: { b: Booking; side: Side; act: Act; busy: boolean }) {
  const offer = [...b.chat].reverse().find((m) => m.amount != null);
  const [amount, setAmount] = useState("");
  const value = Number(amount);
  const valid = value >= b.minPrice && value <= b.maxPrice;
  const mine = offer?.from === side;
  const open = offer?.status === "open";
  const amounts = split(offer?.amount ?? b.listedPrice);

  return (
    <Card className="bg-brand-tint">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{mine ? "Your price" : `${b.other.name.split(" ")[0]}'s price`}</p>
        <Tag tone={open ? "warn" : "bad"}>{!open ? "Declined" : mine ? "Waiting for reply" : "Reply now"}</Tag>
      </div>
      <p className={cx("tabular text-4xl font-extrabold", !open && "text-ink-2 line-through decoration-2")}>{inr(offer?.amount ?? b.listedPrice)}</p>
      <p className="text-sm">{side === "customer" ? `You pay ${inr(amounts.clientTotal)} in all, with the 1% charge.` : `You receive ${inr(amounts.payout)} after the 1% charge.`}</p>

      {open && !mine && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="line" disabled={busy} onClick={() => act({ type: "decline" })}>Say no</Button>
          <Button disabled={busy} onClick={() => act({ type: "accept" })}>Accept</Button>
        </div>
      )}

      <form className="mt-3 border-t border-ink pt-3" onSubmit={async (e) => { e.preventDefault(); if (valid && (await act({ type: "offer", amount: value }))) setAmount(""); }}>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-bold">Send a different price for the whole job</label>
        <div className="flex gap-2">
          <input id="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="₹" className={cx(inputClass, "tabular min-w-0 text-lg font-bold")} />
          <Button type="submit" variant="ink" className="shrink-0" disabled={!valid || busy}>Send</Button>
        </div>
        <p className="mt-1 text-sm text-ink-2">From {inr(b.minPrice)} to {inr(b.maxPrice)}.</p>
      </form>

      {side === "worker" && <Button variant="danger" block className="mt-3" disabled={busy} onClick={() => act({ type: "reject" })}>I cannot take this job</Button>}
    </Card>
  );
}

function Pay({ first, amount, busy, onPay }: { first: boolean; amount: number; busy: boolean; onPay: (method: string) => void }) {
  const [method, setMethod] = useState<string>(PAY_METHODS[0]);
  return (
    <Card className="bg-brand-tint">
      <h2 className="text-lg font-bold">{first ? "Pay the first half" : "Pay the second half"}</h2>
      <p className="tabular text-4xl font-extrabold">{inr(amount)}</p>
      <p className="text-ink-2">{first ? "Your money is kept safe until the job is done." : "Pay only after you have checked the work."}</p>
      <fieldset className="my-3 flex flex-wrap gap-2">
        <legend className="sr-only">Payment method</legend>
        {PAY_METHODS.map((m) => (
          <label key={m} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 border-ink px-4 text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", method === m ? "bg-ink text-white" : "bg-white")}>
            <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
            {m}
          </label>
        ))}
      </fieldset>
      <Button size="lg" block disabled={busy} onClick={() => onPay(method)}>{busy ? "Confirming payment…" : `Pay ${inr(amount)} with ${method}`}</Button>
      <p className="mt-2 text-center text-sm text-ink-2">Test payment: no money moves.</p>
    </Card>
  );
}

function Code({ code, ready }: { code: string; ready: boolean }) {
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

function CodeEntry({ tries, wrong, busy, payout, onSend }: { tries: number; wrong: boolean; busy: boolean; payout: number; onSend: (code: string) => Promise<boolean> }) {
  const [code, setCode] = useState("");
  const left = 5 - tries;
  return (
    <Card>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await onSend(code); setCode(""); }}>
        <h2 className="text-xl font-bold">Ask the customer for the 6-digit code</h2>
        <OtpInput label="Completion code" value={code} error={wrong && !code} disabled={left <= 0} onChange={setCode} />
        {left <= 0 ? (
          <p role="alert" className="font-semibold text-bad">Too many wrong tries. Report a problem below so support can help.</p>
        ) : wrong ? (
          <p role="alert" className="font-semibold text-bad">That code is not right. {left} {left === 1 ? "try" : "tries"} left.</p>
        ) : (
          <p className="text-sm text-ink-2">The customer sees it on their booking screen.</p>
        )}
        <Button type="submit" size="lg" block disabled={busy || code.length < 6 || left <= 0}>Finish job and get {inr(payout)}</Button>
      </form>
    </Card>
  );
}

function Chat({ b, side, act }: { b: Booking; side: Side; act: Act }) {
  const [text, setText] = useState("");
  const blocked = LEAK.test(text);
  const closed = b.state === "completed";
  const line = (m: ChatItem) =>
    m.amount != null ? `${m.from === side ? "You" : b.other.name.split(" ")[0]} offered ${inr(m.amount)}` : m.text;
  return (
    <section className="overflow-hidden rounded-card border-2 border-ink bg-white">
      <h2 className="border-b-2 border-ink px-4 py-3 font-bold">Messages</h2>
      <ol aria-live="polite" className="max-h-80 space-y-2 overflow-y-auto bg-ground p-4">
        {b.chat.map((m) => (
          <li key={m.id} className={cx("flex", m.from === side ? "justify-end" : "justify-start")}>
            <p className={cx("max-w-[85%] rounded-control border-2 border-ink px-4 py-2 break-words", m.amount != null ? "bg-brand-tint font-bold" : m.from === side ? "bg-cobalt-deep text-white" : "bg-white")}>
              {line(m)}
              <span className="tabular ml-2 text-xs opacity-75">{m.at}</span>
            </p>
          </li>
        ))}
      </ol>
      {!closed && (
        <form className="border-t-2 border-ink p-3" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await act({ type: "say", text }))) setText(""); }}>
          {blocked && <p role="alert" className="mb-2 rounded-control bg-bad-tint p-3 text-sm font-semibold text-bad">Phone numbers and paying outside the app are not allowed. Your money would not be protected.</p>}
          <div className="flex gap-2">
            <input aria-label="Message" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Message" className={cx(inputClass, "min-w-0")} />
            <Button type="submit" variant="ink" aria-label="Send message" disabled={!text.trim() || blocked}>
              <SendHorizontal aria-hidden className="size-5" />
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function ReviewForm({ name, busy, onSend }: { name: string; busy: boolean; onSend: (stars: number, comment: string) => void }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <Card>
      <h2 className="text-xl font-bold">Rate {name.split(" ")[0]}</h2>
      <div role="radiogroup" aria-label="Rating" className="my-2 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} stars`} onClick={() => setStars(n)} className="grid size-12 place-items-center rounded-full">
            <Star aria-hidden className={cx("size-9 text-ink", n <= stars && "fill-mustard")} />
          </button>
        ))}
      </div>
      <textarea aria-label="Comment" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What went well?" className={cx(inputClass, "h-auto py-2")} />
      <Button block className="mt-3" disabled={!stars || busy} onClick={() => onSend(stars, comment)}>Submit rating</Button>
    </Card>
  );
}

/** Cancelling, late workers, problems and complaints. */
function Trouble({ b, side, act }: { b: Booking; side: Side; act: Act }) {
  const [open, setOpen] = useState<"" | "cancel" | "report">("");
  const [reason, setReason] = useState("");
  const canCancel = side === "customer" ? ["negotiating", "locked", "advance"].includes(b.state) : ["locked", "advance"].includes(b.state);
  const holds = (side === "customer" ? ["advance", "arrived", "workdone", "finalpaid"] : ["arrived", "workdone", "finalpaid"]).includes(b.state);
  const link = "block w-full py-2 text-center font-semibold underline underline-offset-4";

  return (
    <div className="space-y-2">
      {b.canReportNoShow && <Button variant="danger" block onClick={() => act({ type: "noshow" })}>Worker did not arrive. Ask for a refund</Button>}
      {["advance", "arrived"].includes(b.state) && <p className="text-center text-sm text-ink-2">In danger? Call 112.</p>}

      {open === "cancel" ? (
        <Card>
          <p className="font-bold">Cancel this booking?</p>
          <p className="text-ink-2">
            {side === "worker" ? "The customer is told at once and gets all their money back." : b.cancelFee ? `A cancellation fee of ${inr(b.cancelFee)} is kept. The rest is refunded.` : "No cancellation fee. Anything you paid is refunded."}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="line" onClick={() => setOpen("")}>Keep it</Button>
            <Button variant="danger" onClick={async () => { await act({ type: "cancel" }); setOpen(""); }}>Cancel booking</Button>
          </div>
        </Card>
      ) : canCancel ? (
        <button type="button" className={link} onClick={() => setOpen("cancel")}>Cancel booking</button>
      ) : null}

      {open === "report" ? (
        <Card>
          <p className="font-bold">{holds ? "Hold the money and ask support to check?" : "Send a complaint to support"}</p>
          <textarea aria-label="What went wrong" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What went wrong?" className={cx(inputClass, "mt-2 h-auto py-2")} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="line" onClick={() => setOpen("")}>Close</Button>
            <Button variant="ink" disabled={!reason.trim()} onClick={async () => { if (await act({ type: holds ? "dispute" : "complain", reason })) { setOpen(""); setReason(""); } }}>Send report</Button>
          </div>
        </Card>
      ) : b.state !== "disputed" && (
        <button type="button" className={link} onClick={() => setOpen("report")}>Report a problem</button>
      )}
    </div>
  );
}
