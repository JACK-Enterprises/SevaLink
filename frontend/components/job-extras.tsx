"use client";

// Parts of the booking screen: changing the time, work photos, and booking the same worker again.
import { useEffect, useState } from "react";
import { CalendarClock, RotateCcw, Timer } from "lucide-react";
import { api, useAction } from "@/lib/api";
import { when } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Booking, Side } from "@shared/types";
import { PhotoButton, Photos, shrink } from "./photos";
import { Button, ButtonLink, Card, ErrorNote } from "./ui";
import { WhenPicker } from "./when-picker";

type Act = (action: object) => Promise<boolean>;

export const againHref = (workerId: string, bookingId: string) => `/customer/book?w=${workerId}&from=${encodeURIComponent(bookingId)}`;

export function BookAgain({ workerId, bookingId, name }: { workerId: string; bookingId: string; name: string }) {
  const t = useT();
  return (
    <ButtonLink href={againHref(workerId, bookingId)} size="lg" block>
      <RotateCcw aria-hidden className="size-5" /> {t("Book {name} again", { name: name.split(" ")[0] })}
    </ButtonLink>
  );
}

/** Either side asks for a new time; the booking moves only when the other agrees. */
export function Reschedule({ b, side, act, busy }: { b: Booking; side: Side; act: Act; busy: boolean }) {
  const t = useT();
  const { locale } = useLang();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState("");
  if (!b.hours || !["negotiating", "locked", "advance"].includes(b.state)) return null;
  const name = b.other.name.split(" ")[0];

  if (b.reschedule)
    return (
      <Card className="space-y-2 bg-sky">
        <p className="flex items-center gap-2 font-bold">
          <CalendarClock aria-hidden className="size-5 shrink-0" />
          {t(b.reschedule.mine ? "You asked for a new time" : "{name} asks for a new time", { name })}
        </p>
        <p className="tabular text-xl font-extrabold">{when(b.reschedule.at, locale)}</p>
        {b.reschedule.mine ? (
          <>
            <p className="text-sm">{t("The old time stays until {name} agrees.", { name })}</p>
            <Button variant="line" block disabled={busy} onClick={() => act({ type: "reschedule-reply", accept: false })}>{t("Withdraw the request")}</Button>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button variant="line" disabled={busy} onClick={() => act({ type: "reschedule-reply", accept: false })}>{t("Keep old time")}</Button>
            <Button disabled={busy} onClick={() => act({ type: "reschedule-reply", accept: true })}>{t("Agree")}</Button>
          </div>
        )}
      </Card>
    );

  if (!open)
    return (
      <Button variant="line" block onClick={() => { setAt(""); setOpen(true); }}>
        <CalendarClock aria-hidden className="size-5" /> {t("Change the time")}
      </Button>
    );

  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-bold">{t("Pick a new time")}</h2>
      <p className="text-sm text-ink-2">{t("Booked for")}: {when(b.when, locale)}</p>
      <WhenPicker days={b.hours.days} start={b.hours.start} end={b.hours.end} value={at} onChange={setAt} />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="line" onClick={() => setOpen(false)}>{t("Close")}</Button>
        <Button disabled={!at || busy} onClick={async () => { if (await act({ type: "reschedule", at })) setOpen(false); }}>{t("Ask for this time")}</Button>
      </div>
    </Card>
  );
}

/** How long the worker has been on the job. */
function OnSite({ from, to }: { from: string; to: string | null }) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (to) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [to]);
  const seconds = Math.max(0, Math.floor(((to ? Date.parse(to) : now) - Date.parse(from)) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <p className="flex items-center gap-2 font-bold">
      <Timer aria-hidden className="size-5" /> {t(to ? "Time taken" : "Time on the job")}
      <span className="tabular ml-auto text-2xl font-extrabold">{two(Math.floor(seconds / 3600))}:{two(Math.floor(seconds / 60) % 60)}:{two(seconds % 60)}</span>
    </p>
  );
}

export function WorkRecord({ b, side, reload }: { b: Booking; side: Side; reload: () => void }) {
  const t = useT();
  const action = useAction();
  const { before, after, arrivedAt, doneAt } = b.work;
  const canBefore = side === "worker" && b.state === "arrived";
  const canAfter = side === "worker" && (b.state === "arrived" || b.state === "workdone");
  const atWork = b.state === "arrived";
  if (!canBefore && !canAfter && !before.length && !after.length && !arrivedAt) return null;

  const add = (kind: "before" | "after") => async (files: File[]) => {
    await action.run(async () => {
      for (const file of files.slice(0, 4)) await api("files", { kind, bookingId: b.id, data: await shrink(file) });
    });
    reload();
  };
  const remove = async (id: string) => {
    await action.run(() => api("files/remove", { id }));
    reload();
  };

  const group = (title: string, kind: "before" | "after", photos: Booking["photos"], open: boolean) => (
    <div>
      <h3 className="mb-1.5 text-sm font-bold">{t(title)}</h3>
      {photos.length > 0 ? <Photos photos={photos} onRemove={open ? remove : undefined} /> : !open && <p className="text-sm text-ink-2">{t("No photos.")}</p>}
      {open && photos.length < 4 && (
        <div className="mt-2">
          <PhotoButton label={t(kind === "before" ? "Add before photo" : "Add after photo")} multiple onPick={add(kind)} />
        </div>
      )}
    </div>
  );

  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-bold">{t("Work record")}</h2>
      {arrivedAt && (atWork || doneAt) && <OnSite from={arrivedAt} to={atWork ? null : doneAt} />}
      {action.error && <ErrorNote>{action.error}</ErrorNote>}
      {group("Before the work", "before", before, canBefore)}
      {group("After the work", "after", after, canAfter)}
    </Card>
  );
}
