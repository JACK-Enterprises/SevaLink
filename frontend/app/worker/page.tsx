"use client";

import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { BookingItem } from "@/components/booking-list";
import { Logo } from "@/components/brand";
import { BellLink } from "@/components/shell";
import { ButtonLink, Card, ErrorNote, Loading, Switch, cx } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { inr } from "@shared/money";
import { isOpen, type BookingRow } from "@shared/types";

export default function WorkerHome() {
  const { me, worker, announcements, refresh } = useSession();
  const t = useT();
  const bookings = useLoad<BookingRow[]>("bookings", 5000);
  const money = useLoad<{ today: number; total: number; rows: unknown[] }>("worker/earnings", 20000);
  const action = useAction();
  const approved = worker?.status === "approved";
  const online = approved && worker.online;
  const open = bookings.data?.filter((b) => isOpen(b.state)) ?? [];
  const requests = open.filter((b) => b.state === "negotiating");
  const active = open.filter((b) => b.state !== "negotiating");

  const title = !approved ? (worker?.status === "pending" ? "Being checked" : worker?.status === "rejected" ? "Please correct your profile" : "Finish your profile") : online ? "You are online" : "You are offline";
  const text = !approved
    ? worker?.status === "pending" ? "An admin is checking your details. We will tell you here." : "Customers can see you only after an admin approves your profile."
    : online ? "Customers can find you and book you now." : "Turn the switch on to get instant work.";

  return (
    <div className="mx-auto w-full max-w-2xl flex-1">
      <div className={cx("border-b-2 border-ink p-5 lg:mt-2 lg:rounded-card lg:border-2", online ? "bg-brand" : approved ? "on-dark bg-navy text-white" : "bg-sky")}>
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <Logo href="/worker" size={28} />
          <span className="flex gap-2">
            <BellLink />
            <Link href="/help?for=worker" aria-label={t("Help")} className="grid size-11 place-items-center rounded-full border-2 border-ink bg-white text-ink"><CircleHelp aria-hidden className="size-5" /></Link>
          </span>
        </div>
        {me && <p className="mb-2 text-lg font-bold">{t("Welcome back, {name}", { name: me.name.split(" ")[0] })}</p>}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">{t(title)}</h1>
            <p className="font-semibold">{t(text)}</p>
          </div>
          {approved && <Switch label={t("Online")} checked={online} onChange={(v) => action.run(async () => { await api("worker/online", { online: v }); refresh(); })} />}
        </div>
        {!approved && worker?.status !== "pending" && <ButtonLink href="/worker/profile" variant="ink" className="mt-3">{t("Open profile")}</ButtonLink>}
      </div>

      <div className="space-y-4 p-4 lg:px-0 lg:pb-8">
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        {announcements.map((a) => (
          <Card key={a.id} className="bg-sky p-4">
            <p className="font-extrabold">{a.title}</p>
            {a.body && <p className="text-sm">{a.body}</p>}
          </Card>
        ))}

        <div className="grid grid-cols-3 gap-2 text-center">
          {[[t("Today"), inr(money.data?.today ?? 0), "bg-sky"], [t("Jobs paid"), String(money.data?.rows.length ?? 0), "bg-white"], [t("Total"), inr(money.data?.total ?? 0), "bg-gold"]].map(([l, v, tone]) => (
            <Card key={l} className={cx("p-3", tone)}>
              <p className="tabular text-xl font-bold">{v}</p>
              <p className="text-sm font-medium">{l}</p>
            </Card>
          ))}
        </div>

        {bookings.error && <ErrorNote>{bookings.error}</ErrorNote>}
        {!bookings.data && !bookings.error && <Loading />}
        {active.length > 0 && (
          <>
            <h2 className="text-xl font-bold">{t("Your active jobs")}</h2>
            {active.map((b) => <BookingItem key={b.id} b={b} side="worker" />)}
          </>
        )}
        {bookings.data && (
          <>
            <h2 className="text-xl font-bold">{t("New requests")}</h2>
            {requests.length ? requests.map((b) => <BookingItem key={b.id} b={b} side="worker" />) : (
              <Card><p className="font-bold">{t("No new requests.")}</p><p className="text-ink-2">{t(me && online ? "Stay online. New ones appear here." : "Requests from customers appear here.")}</p></Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
