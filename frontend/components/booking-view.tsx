"use client";

// One booking, seen by the customer or the worker. The server decides what is allowed.
import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Lock, Navigation, SendHorizontal, Star } from "lucide-react";
import { api, useAction, useLoad } from "@/lib/api";
import { when } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { inr, split } from "@shared/money";
import { CASH, LEAK, PAY_METHODS, WALLET, stageLabel, unitLabel, type Booking, type ChatItem, type Side } from "@shared/types";
import { BookAgain, Reschedule, WorkRecord } from "./job-extras";
import { ShareLocation } from "./live-location";
import { about } from "./location";
import { LiveMap } from "./map";
import { OtpInput } from "./otp-input";
import { Photos } from "./photos";
import { Page } from "./shell";
import { StatusGuide } from "./status-guide";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Field, Loading, Rating, Row, Tag, cx, inputClass, stageTone } from "./ui";

type Act = (action: object) => Promise<boolean>;

/** Straight-line distance, in words. */
function away(a: [number, number], b: [number, number]) {
  const km = Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] * Math.PI) / 180)) * 111;
  return about(Math.round(km * 1000 / 50) * 50);
}

export function BookingView({ id, side }: { id: string; side: Side }) {
  const load = useLoad<Booking>(`booking?id=${encodeURIComponent(id)}`, 3000);
  const action = useAction();
  const t = useT();
  const { locale } = useLang();
  const [wrong, setWrong] = useState(false);
  const back = side === "customer" ? "/customer/bookings" : "/worker/jobs";
  const b = load.data;

  if (!b) return <Page title={t("Booking")} back={back}>{load.error ? <ErrorNote>{load.error}</ErrorNote> : <Loading />}</Page>;

  const act: Act = (a) =>
    action.run(async () => {
      const res = await api<{ ok: boolean; booking: Booking }>("booking", { id, action: a });
      load.setData(res.booking);
      setWrong(!res.ok);
    });

  const price = b.price ?? [...b.chat].reverse().find((m) => m.amount != null)?.amount ?? b.listedPrice;
  const money = split(price, b.customerPct, b.workerPct, b.extras);
  const paidOne = ["advance", "arrived", "workdone", "finalpaid", "completed"].includes(b.state);
  const paidTwo = ["finalpaid", "completed"].includes(b.state);
  const agreed = b.price != null && !["negotiating", "rejected"].includes(b.state);

  return (
    <Page title={`${t("Booking")} ${b.id}`} back={back}>
      {load.error && <ErrorNote>{load.error}</ErrorNote>}
      <StatusGuide side={side} stage={b.state} name={b.other.name} />
      {b.note && <Card className="font-semibold">{t(b.note)}</Card>}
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
          <Tag tone={stageTone(b.state)}>{t(stageLabel[b.state])}</Tag>
          {b.emergency && <Tag tone="bad">{t("Emergency")}</Tag>}
        </div>
        <div className="mt-3 border-t border-line pt-2">
          <Row label={t("Work")} value={t(b.categoryName)} />
          <Row label={t(b.kind === "instant" ? "Asked for now" : "Booked for")} value={when(b.when, locale)} />
          <Row label={t("Charged")} value={b.unit === "fixed" ? t("Fixed for the job") : t(b.unit === "hourly" ? "{n} hours" : "{n} days", { n: b.units })} />
        </div>
        <p className="mt-2">{b.details}</p>
        <p className="mt-2 text-sm text-ink-2">{t(b.address)}</p>
        {b.photos.length > 0 && <div className="mt-3"><Photos photos={b.photos} /></div>}
        {side === "worker" && b.pos && agreed && ["locked", "advance", "arrived"].includes(b.state) && (
          <ButtonLink variant="line" block className="mt-3" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${b.pos[0]},${b.pos[1]}`}>
            <Navigation aria-hidden className="size-4" /> {t("Directions")}
          </ButtonLink>
        )}
      </Card>

      {b.pos && ["advance", "arrived"].includes(b.state) && (
        <div>
          <div className="relative z-0 h-52 overflow-hidden rounded-card border-2 border-ink">
            <LiveMap center={b.pos} pins={[]} label={t("Job address")} mover={b.mover ? { pos: b.mover, label: b.other.name.split(" ")[0] } : null} />
          </div>
          {b.mover && <p role="status" className="mt-1 text-sm font-semibold">{t("{name} is about {d} away.", { name: b.other.name.split(" ")[0], d: away(b.mover, b.pos) })}</p>}
        </div>
      )}

      {b.state === "negotiating" && <PriceTalk b={b} side={side} act={act} busy={action.busy} />}
      <Reschedule b={b} side={side} act={act} busy={action.busy} />

      {side === "customer" && (b.state === "locked" || b.state === "workdone") && (
        <Pay first={b.state === "locked"} amount={b.state === "locked" ? money.advance : money.final} cash={b.cashAllowed && b.state === "workdone"} wallet={b.walletBalance ?? 0} busy={action.busy} onPay={(method) => act({ type: "pay", method })} />
      )}

      {side === "customer" && b.otp && <Code code={b.otp} ready={b.state === "finalpaid"} />}

      {side === "worker" && b.state === "advance" && <ShareLocation send={act} />}
      {side === "worker" && b.state === "advance" && <Button size="lg" block disabled={action.busy} onClick={() => act({ type: "arrived" })}>{t("I have arrived")}</Button>}
      {side === "worker" && b.state === "arrived" && (
        <>
          <Material extras={b.extras} note={b.extrasNote} payout={money.payout} busy={action.busy} onSave={(amount, note) => act({ type: "extra", amount, note })} />
          <Button size="lg" block className="mb-4" disabled={action.busy} onClick={() => act({ type: "workdone" })}>{t("Work complete")}</Button>
        </>
      )}
      <WorkRecord b={b} side={side} reload={load.reload} />
      {side === "worker" && b.state === "workdone" && (
        <Card className="flex gap-3 bg-brand-tint">
          <Lock aria-hidden className="size-6 shrink-0" />
          <p><b>{t("Waiting for the second payment of {amount}.", { amount: inr(money.final) })}</b> {t("The code box opens once it is paid.")}</p>
        </Card>
      )}
      {side === "worker" && b.state === "finalpaid" && (
        <>
          {b.paidCash && <Card className="bg-brand-tint font-bold">{t("Take {amount} in cash from the customer before you finish.", { amount: inr(money.final) })}</Card>}
          <CodeEntry tries={b.otpTries} wrong={wrong} busy={action.busy} payout={money.payout} onSend={(code) => act({ type: "code", code })} />
        </>
      )}

      {b.refund && (
        <Card className="bg-brand-tint">
          <Row strong label={t(side === "customer" ? "Your refund" : "Refund to customer")} value={inr(b.refund.amount)} />
          <p className="text-sm">{t(b.refund.status === "processed" ? "Processed." : "Being processed.")}</p>
          {side === "customer" && b.refund.toWallet > 0 && <p className="text-sm font-bold">{t("{amount} is back in your wallet.", { amount: inr(b.refund.toWallet) })}</p>}
        </Card>
      )}

      {b.problem && (
        <Card className={b.problem.status === "open" ? "bg-bad-tint" : "bg-good-tint"}>
          <p className="flex flex-wrap items-center gap-2 font-bold">
            <Tag tone="good"><BadgeCheck aria-hidden className="size-3.5" /> {t("LabourSathi Support")}</Tag>
            {t(b.problem.status === "open" ? "Problem reported. Support is checking." : "Support has replied")}
          </p>
          <p>{b.problem.resolution || b.problem.reason}</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-1 font-bold">{t(agreed ? "Money" : "If this price is agreed")}</h2>
        <Row label={agreed ? t("Agreed price") : `${t("Listed price")} (${t(unitLabel[b.unit])})`} value={inr(agreed ? price : b.listedPrice)} />
        {b.extras > 0 && <Row label={`${t("Material")}: ${b.extrasNote}`} value={inr(b.extras)} />}
        {side === "customer" ? (
          <>
            <Row label={t("LabourSathi charge ({p}%)", { p: b.customerPct })} value={inr(money.fee)} />
            <Row label={t("First half")} value={`${inr(money.advance)}${paidOne ? ` · ${t("paid")}` : ""}`} />
            <Row label={t("Second half")} value={`${inr(money.final)}${paidTwo ? ` · ${t("paid")}` : ""}`} />
            <Row strong label={t("Total")} value={inr(money.clientTotal)} />
            <p className="text-sm text-ink-2">{t("Payments are held in UPI escrow and released only with your code.")}</p>
          </>
        ) : (
          <>
            <Row label={t("LabourSathi charge ({p}%)", { p: b.workerPct })} value={`− ${inr(money.workerFee)}`} />
            <Row strong label={t("You receive")} value={inr(money.payout)} />
            <p className="text-sm text-ink-2">{t(b.paidCash ? "The second half is paid to you in cash. The rest comes from UPI escrow." : "Payments are held in UPI escrow and released when you enter the code.")}</p>
          </>
        )}
      </Card>

      {b.state === "completed" && !b.reviewed && <ReviewForm name={b.other.name} busy={action.busy} onSend={(stars, comment) => act({ type: "review", stars, comment })} />}
      {b.state === "completed" && b.reviewed && <Card className="bg-good-tint font-bold text-good">{t("Thank you. Your rating is saved.")}</Card>}

      {side === "customer" && ["completed", "cancelled", "rejected"].includes(b.state) && <BookAgain workerId={b.workerId} bookingId={b.id} name={b.other.name} />}

      {!["rejected", "cancelled"].includes(b.state) && <Chat b={b} side={side} act={act} />}

      <Trouble b={b} side={side} act={act} />
    </Page>
  );
}

function PriceTalk({ b, side, act, busy }: { b: Booking; side: Side; act: Act; busy: boolean }) {
  const t = useT();
  const offer = [...b.chat].reverse().find((m) => m.amount != null);
  const [amount, setAmount] = useState("");
  const value = Number(amount);
  const valid = value >= b.minPrice && value <= b.maxPrice;
  const mine = offer?.from === side;
  const open = offer?.status === "open";
  const amounts = split(offer?.amount ?? b.listedPrice, b.customerPct, b.workerPct);

  return (
    <Card className="bg-brand-tint">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{mine ? t("Your price") : t("Price from {name}", { name: b.other.name.split(" ")[0] })}</p>
        <Tag tone={open ? "warn" : "bad"}>{t(!open ? "Declined" : mine ? "Waiting for reply" : "Reply now")}</Tag>
      </div>
      <p className={cx("tabular text-4xl font-extrabold", !open && "text-ink-2 line-through decoration-2")}>{inr(offer?.amount ?? b.listedPrice)}</p>
      <p className="text-sm">{side === "customer" ? t("You pay {amount} in all, with the {p}% charge.", { amount: inr(amounts.clientTotal), p: b.customerPct }) : t("You receive {amount} after the {p}% charge.", { amount: inr(amounts.payout), p: b.workerPct })}</p>

      {open && !mine && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="line" disabled={busy} onClick={() => act({ type: "decline" })}>{t("Say no")}</Button>
          <Button disabled={busy} onClick={() => act({ type: "accept" })}>{t("Accept")}</Button>
        </div>
      )}

      <form className="mt-3 border-t border-ink pt-3" onSubmit={async (e) => { e.preventDefault(); if (valid && (await act({ type: "offer", amount: value }))) setAmount(""); }}>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-bold">{t("Send a different price for the whole job")}</label>
        <div className="flex gap-2">
          <input id="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder="₹" className={cx(inputClass, "tabular min-w-0 text-lg font-bold")} />
          <Button type="submit" variant="ink" className="shrink-0" disabled={!valid || busy}>{t("Send")}</Button>
        </div>
        <p className="mt-1 text-sm text-ink-2">{t("From {a} to {b}.", { a: inr(b.minPrice), b: inr(b.maxPrice) })}</p>
      </form>

      {side === "worker" && <Button variant="danger" block className="mt-3" disabled={busy} onClick={() => act({ type: "reject" })}>{t("I cannot take this job")}</Button>}
    </Card>
  );
}

/** The worker adds what they bought. It is paid with the second half. */
function Material({ extras, note, payout, busy, onSave }: { extras: number; note: string; payout: number; busy: boolean; onSave: (amount: number, note: string) => Promise<boolean> }) {
  const t = useT();
  const [amount, setAmount] = useState(extras ? String(extras) : "");
  const [what, setWhat] = useState(note);
  return (
    <Card>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onSave(Number(amount) || 0, what); }}>
        <h2 className="text-lg font-bold">{t("Material or parts cost")}</h2>
        <p className="text-sm text-ink-2">{t("Add this only if you bought something for the job. The customer pays it with the second half.")}</p>
        <Field label={t("Amount in ₹")}><input inputMode="numeric" maxLength={5} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} className={cx(inputClass, "tabular")} /></Field>
        <Field label={t("What did you buy?")}><input maxLength={100} required={Number(amount) > 0} value={what} onChange={(e) => setWhat(e.target.value)} className={inputClass} /></Field>
        <Button type="submit" variant="line" block disabled={busy || (!amount && !extras)}>{t("Save material cost")}</Button>
        <Row strong label={t("You receive")} value={inr(payout)} />
      </form>
    </Card>
  );
}

function Pay({ first, amount, cash, wallet, busy, onPay }: { first: boolean; amount: number; cash: boolean; wallet: number; busy: boolean; onPay: (method: string) => void }) {
  const t = useT();
  const [method, setMethod] = useState<string>(PAY_METHODS[0]);
  const short = method === WALLET && wallet < amount;
  return (
    <Card className="bg-brand-tint">
      <h2 className="text-lg font-bold">{t(first ? "Pay the first half" : "Pay the second half")}</h2>
      <p className="tabular text-4xl font-extrabold">{inr(amount)}</p>
      <p className="text-ink-2">{t(first ? "Your money is held in UPI escrow until the job is done." : "Pay only after you have checked the work.")}</p>
      <fieldset className="my-3 flex flex-wrap gap-2">
        <legend className="sr-only">{t("Payment method")}</legend>
        {[WALLET, ...PAY_METHODS, ...(cash ? [CASH] : [])].map((m) => (
          <label key={m} className={cx("grid min-h-11 cursor-pointer place-items-center rounded-full border-2 border-ink px-4 text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", method === m ? "bg-navy text-white" : "bg-white")}>
            <input type="radio" name="method" className="sr-only" checked={method === m} onChange={() => setMethod(m)} />
            {t(m)}
          </label>
        ))}
      </fieldset>
      {method === WALLET && (
        <p className={cx("mb-3 font-bold", short && "text-bad")}>
          {t("In your wallet: {amount}", { amount: inr(wallet) })}{" "}
          <Link href="/customer/wallet" className="underline underline-offset-4">{t("Add money")}</Link>
        </p>
      )}
      <Button size="lg" block disabled={busy || short} onClick={() => onPay(method)}>{busy ? t("Confirming payment…") : t("Pay {amount} with {method}", { amount: inr(amount), method: t(method) })}</Button>
      <p className="mt-2 text-center text-sm text-ink-2">{t(method === CASH ? "Hand the cash to the worker yourself." : "Test payment: no money moves.")}</p>
    </Card>
  );
}

function Code({ code, ready }: { code: string; ready: boolean }) {
  const t = useT();
  return (
    <section aria-label={t("Your completion code")} className="on-dark rounded-card border-2 border-ink bg-navy p-5 text-center text-white">
      <h2 className="text-lg font-extrabold text-brand">{t(ready ? "Happy with the work? Tell them this code" : "Your completion code")}</h2>
      <p className="my-3 flex justify-center gap-1.5">
        <span className="sr-only">{code.split("").join(" ")}</span>
        {code.split("").map((d, i) => (
          <span key={i} aria-hidden className="otp-digit tabular grid h-16 w-12 place-items-center rounded-lg border-2 border-ink bg-white text-4xl font-extrabold text-ink" style={{ animationDelay: `${i * 60}ms` }}>{d}</span>
        ))}
      </p>
      <p className="font-medium">{t(ready ? "This releases the payment. Share it only when the job is finished." : "Keep it to yourself until the work is finished and checked.")}</p>
    </section>
  );
}

function CodeEntry({ tries, wrong, busy, payout, onSend }: { tries: number; wrong: boolean; busy: boolean; payout: number; onSend: (code: string) => Promise<boolean> }) {
  const t = useT();
  const [code, setCode] = useState("");
  const left = 5 - tries;
  return (
    <Card>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await onSend(code); setCode(""); }}>
        <h2 className="text-xl font-bold">{t("Ask the customer for the 6-digit code")}</h2>
        <OtpInput label={t("Completion code")} value={code} error={wrong && !code} disabled={left <= 0} onChange={setCode} />
        {left <= 0 ? (
          <p role="alert" className="font-semibold text-bad">{t("Too many wrong tries. Report a problem below so support can help.")}</p>
        ) : wrong ? (
          <p role="alert" className="font-semibold text-bad">{t("That code is not right.")} {left === 1 ? t("1 try left.") : t("{n} tries left.", { n: left })}</p>
        ) : (
          <p className="text-sm text-ink-2">{t("The customer sees it on their booking screen.")}</p>
        )}
        <Button type="submit" size="lg" block disabled={busy || code.length < 6 || left <= 0}>{t("Finish job and get {amount}", { amount: inr(payout) })}</Button>
      </form>
    </Card>
  );
}

function Chat({ b, side, act }: { b: Booking; side: Side; act: Act }) {
  const t = useT();
  const [text, setText] = useState("");
  const blocked = LEAK.test(text);
  const closed = b.state === "completed";
  const line = (m: ChatItem) =>
    m.amount == null ? m.text : m.from === side ? t("You offered {amount}", { amount: inr(m.amount) }) : t("{name} offered {amount}", { name: b.other.name.split(" ")[0], amount: inr(m.amount) });
  return (
    <section className="overflow-hidden rounded-card border-2 border-ink bg-white">
      <h2 className="border-b-2 border-ink px-4 py-3 font-bold">{t("Messages")}</h2>
      <ol aria-live="polite" className="max-h-80 space-y-2 overflow-y-auto bg-ground p-4">
        {b.chat.map((m) => (
          <li key={m.id} className={cx("flex", m.from === side ? "justify-end" : "justify-start")}>
            <p className={cx("max-w-[85%] rounded-control border-2 border-ink px-4 py-2 break-words", m.amount != null ? "bg-brand-tint font-bold" : m.from === side ? "bg-navy text-white" : "bg-white")}>
              {line(m)}
              <span className="tabular ml-2 text-xs opacity-75">{m.at}</span>
            </p>
          </li>
        ))}
      </ol>
      {!closed && (
        <form className="border-t-2 border-ink p-3" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await act({ type: "say", text }))) setText(""); }}>
          {blocked && <p role="alert" className="mb-2 rounded-control bg-bad-tint p-3 text-sm font-semibold text-bad">{t("Phone numbers and paying outside the app are not allowed. Your money would not be protected.")}</p>}
          <div className="flex gap-2">
            <input aria-label={t("Message")} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={t("Message")} className={cx(inputClass, "min-w-0")} />
            <Button type="submit" variant="ink" aria-label={t("Send message")} disabled={!text.trim() || blocked}>
              <SendHorizontal aria-hidden className="size-5" />
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function ReviewForm({ name, busy, onSend }: { name: string; busy: boolean; onSend: (stars: number, comment: string) => void }) {
  const t = useT();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <Card>
      <h2 className="text-xl font-bold">{t("Rate {name}", { name: name.split(" ")[0] })}</h2>
      <div role="radiogroup" aria-label={t("Rating")} className="my-2 flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={t("{n} stars", { n })} onClick={() => setStars(n)} className="grid size-12 place-items-center rounded-full">
            <Star aria-hidden className={cx("size-9 text-ink", n <= stars && "fill-gold")} />
          </button>
        ))}
      </div>
      <textarea aria-label={t("Comment")} rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("What went well?")} className={cx(inputClass, "h-auto py-2")} />
      <Button block className="mt-3" disabled={!stars || busy} onClick={() => onSend(stars, comment)}>{t("Submit rating")}</Button>
    </Card>
  );
}

/** Cancelling, late workers, problems and complaints. */
function Trouble({ b, side, act }: { b: Booking; side: Side; act: Act }) {
  const t = useT();
  const [open, setOpen] = useState<"" | "cancel" | "report">("");
  const [reason, setReason] = useState("");
  const canCancel = side === "customer" ? ["negotiating", "locked", "advance"].includes(b.state) : ["locked", "advance"].includes(b.state);
  const holds = (side === "customer" ? ["advance", "arrived", "workdone", "finalpaid"] : ["arrived", "workdone", "finalpaid"]).includes(b.state);
  const link = "block w-full py-2 text-center font-semibold underline underline-offset-4";

  return (
    <div className="space-y-2">
      {b.canReportNoShow && <Button variant="danger" block onClick={() => act({ type: "noshow" })}>{t("Worker did not arrive. Ask for a refund")}</Button>}
      {["advance", "arrived"].includes(b.state) && <p className="text-center text-sm text-ink-2">{t("In danger? Call 112.")}</p>}

      {open === "cancel" ? (
        <Card>
          <p className="font-bold">{t("Cancel this booking?")}</p>
          <p className="text-ink-2">
            {side === "worker" ? t("The customer is told at once and gets all their money back.") : b.cancelFee ? t("A cancellation fee of {amount} is kept. The rest is refunded.", { amount: inr(b.cancelFee) }) : t("No cancellation fee. Anything you paid is refunded.")}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="line" onClick={() => setOpen("")}>{t("Keep it")}</Button>
            <Button variant="danger" onClick={async () => { await act({ type: "cancel" }); setOpen(""); }}>{t("Cancel booking")}</Button>
          </div>
        </Card>
      ) : canCancel ? (
        <button type="button" className={link} onClick={() => setOpen("cancel")}>{t("Cancel booking")}</button>
      ) : null}

      {open === "report" ? (
        <Card>
          <p className="font-bold">{t(holds ? "Hold the money and ask support to check?" : "Send a complaint to support")}</p>
          <textarea aria-label={t("What went wrong?")} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("What went wrong?")} className={cx(inputClass, "mt-2 h-auto py-2")} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="line" onClick={() => setOpen("")}>{t("Close")}</Button>
            <Button variant="ink" disabled={!reason.trim()} onClick={async () => { if (await act({ type: holds ? "dispute" : "complain", reason })) { setOpen(""); setReason(""); } }}>{t("Send report")}</Button>
          </div>
        </Card>
      ) : b.state !== "disputed" && (
        <button type="button" className={link} onClick={() => setOpen("report")}>{t("Report a problem")}</button>
      )}
    </div>
  );
}
