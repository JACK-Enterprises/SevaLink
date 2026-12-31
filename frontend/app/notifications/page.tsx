"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PhoneAlerts } from "@/components/alerts";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";
import { Avatar, Card, ErrorNote, Loading, cx } from "@/components/ui";
import { api, useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { homeFor, useSession } from "@/lib/session";
import type { Notice } from "@shared/types";

export default function Notifications() {
  return (
    <NeedLogin>
      <List />
    </NeedLogin>
  );
}

function List() {
  const { me, refresh } = useSession();
  const t = useT();
  const { data, error } = useLoad<Notice[]>("notifications", 10000);
  const unread = data?.some((n) => !n.seen);
  useEffect(() => {
    if (unread) api("notifications", {}).then(refresh).catch(() => {});
  }, [unread]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Page title={t("Notifications")} back={homeFor(me!.role)}>
      <PhoneAlerts />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? (
        !error && <Loading />
      ) : !data.length ? (
        <Card><p className="font-bold">{t("Nothing new.")}</p><p className="text-ink-2">{t("Updates about your bookings appear here.")}</p></Card>
      ) : (
        <ul className="space-y-2">
          {data.map((n) => {
            const body = (
              <span className={cx("flex items-start gap-3 rounded-control border-2 border-ink p-4", n.seen ? "bg-white" : "bg-brand-tint")}>
                {n.who && <Avatar name={n.who} photoId={n.photoId} size={40} />}
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(n.body)}</span>
                  <span className="text-sm text-ink-2">{n.when}</span>
                </span>
              </span>
            );
            return <li key={n.id}>{n.link ? <Link href={n.link} className="block">{body}</Link> : body}</li>;
          })}
        </ul>
      )}
    </Page>
  );
}
