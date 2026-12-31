"use client";

import Link from "next/link";
import { BadgeCheck, LifeBuoy } from "lucide-react";
import { NeedLogin } from "@/components/need-login";
import { bookingHref } from "@/components/booking-list";
import { Page } from "@/components/shell";
import { Avatar, Card, ErrorNote, Loading, Tag, cx, stageTone } from "@/components/ui";
import { useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { homeFor, useSession } from "@/lib/session";
import { inr } from "@shared/money";
import { stageLabel, type Inbox, type Side } from "@shared/types";

export default function Messages() {
  return (
    <NeedLogin>
      <List />
    </NeedLogin>
  );
}

const row = "flex items-start gap-3 rounded-control border-2 border-ink p-4 hover:bg-brand-tint";

function List() {
  const { me } = useSession();
  const t = useT();
  const { data, error } = useLoad<Inbox>(me!.role === "admin" ? null : "inbox", 5000);
  const side = me!.role as Side;
  return (
    <Page title={t("Messages")} back={homeFor(me!.role)}>
      {me!.role === "admin" && <Card className="font-semibold">Customer and worker messages to support are under Problems.</Card>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {me!.role !== "admin" && !data && !error && <Loading />}
      {data && (
        <ul className="space-y-2">
          <li>
            <Link href="/messages/support" className={cx(row, "bg-white")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-brand">
                <LifeBuoy aria-hidden className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-bold">
                  {t("LabourSathi Support")} <Tag tone="good"><BadgeCheck aria-hidden className="size-3.5" /> {t("Official")}</Tag>
                </span>
                <span className="block truncate text-ink-2">{data.support ? data.support.text : t("Ask us anything about a booking or your account.")}</span>
              </span>
            </Link>
          </li>
          {data.threads.map((m) => (
            <li key={m.id}>
              <Link href={bookingHref(side, m.id)} className={cx(row, m.unread ? "bg-brand-tint" : "bg-white")}>
                <Avatar name={m.other} photoId={m.photoId} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-bold">{m.other}</span>
                    <span className="tabular shrink-0 text-xs text-ink-2">{m.when}</span>
                  </span>
                  <span className={cx("block truncate", m.unread ? "font-bold" : "text-ink-2")}>
                    {m.mine && `${t("You")}: `}
                    {m.amount != null ? t("Price offer: {amount}", { amount: inr(m.amount) }) : m.text}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <Tag tone={stageTone(m.state)}>{t(stageLabel[m.state])}</Tag>
                    <span className="text-xs text-ink-2">{t(m.categoryName)} · {m.id}</span>
                  </span>
                </span>
                {m.unread > 0 && (
                  <span className="tabular grid min-w-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-bad px-1 text-xs font-bold text-white">
                    <span className="sr-only">{t("Unread messages")}: </span>{m.unread > 9 ? "9+" : m.unread}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && !data.threads.length && (
        <Card>
          <p className="font-bold">{t("No messages yet.")}</p>
          <p className="text-ink-2">{t("Chats about your bookings appear here.")}</p>
        </Card>
      )}
    </Page>
  );
}
