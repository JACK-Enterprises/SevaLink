"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, SendHorizontal } from "lucide-react";
import { NeedLogin } from "@/components/need-login";
import { bookingHref } from "@/components/booking-list";
import { Page } from "@/components/shell";
import { Button, Card, ErrorNote, Loading, Tag, cx, inputClass } from "@/components/ui";
import { api, useAction, useLoad } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Side, SupportItem } from "@shared/types";

export default function Support() {
  return (
    <NeedLogin>
      <Thread />
    </NeedLogin>
  );
}

function Thread() {
  const { me } = useSession();
  const t = useT();
  const { data, error, reload } = useLoad<SupportItem[]>("support", 8000);
  const action = useAction();
  const [text, setText] = useState("");
  return (
    <Page title={t("LabourSathi Support")} back="/messages">
      <Card className="bg-brand-tint">
        <p className="mb-2"><Tag tone="good"><BadgeCheck aria-hidden className="size-3.5" /> {t("Official")}</Tag></p>
        <p className="font-semibold">{t("Write what went wrong or what you need. Our team replies here.")}</p>
        <p className="text-sm text-ink-2">{t("In danger? Call 112.")}</p>
      </Card>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data ? !error && <Loading /> : (
        <ol aria-live="polite" className="space-y-2">
          {data.map((m) => (
            <li key={m.id} className="space-y-2">
              <div className="ml-auto w-fit max-w-[85%] rounded-control border-2 border-ink bg-navy px-4 py-2 break-words text-white">
                <p>{m.reason}</p>
                <p className="tabular text-xs opacity-75">
                  {m.when}
                  {m.booking && <> · <Link href={bookingHref(me!.role as Side, m.booking)} className="underline">{m.booking}</Link></>}
                </p>
              </div>
              <div className={cx("w-fit max-w-[85%] rounded-control border-2 border-ink px-4 py-2 break-words", m.resolution ? "bg-white" : "bg-ground text-ink-2")}>
                <p className="text-xs font-bold">{t("LabourSathi Support")}</p>
                <p>{m.resolution || t("Problem reported. Support is checking.")}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {me!.role !== "admin" && (
        <form className="rounded-card border-2 border-ink bg-white p-3" onSubmit={async (e) => {
          e.preventDefault();
          if (await action.run(() => api("support", { text }))) {
            setText("");
            reload();
          }
        }}>
          {action.error && <div className="mb-2"><ErrorNote>{action.error}</ErrorNote></div>}
          <div className="flex gap-2">
            <input aria-label={t("Message to support")} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={t("Message to support")} className={cx(inputClass, "min-w-0")} />
            <Button type="submit" variant="ink" aria-label={t("Send message")} disabled={!text.trim() || action.busy}>
              <SendHorizontal aria-hidden className="size-5" />
            </Button>
          </div>
        </form>
      )}
    </Page>
  );
}
