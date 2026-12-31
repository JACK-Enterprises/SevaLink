"use client";

import { MessageSquare, Wallet } from "lucide-react";
import { Account } from "@/components/account";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { useT } from "@/lib/i18n";

export default function Me() {
  const t = useT();
  return (
    <NeedLogin role="customer">
      <Page title={t("Your account")} back="/customer">
        <div className="grid grid-cols-2 gap-2">
          <ButtonLink href="/customer/wallet" block><Wallet aria-hidden className="size-4" /> {t("Wallet")}</ButtonLink>
          <ButtonLink href="/messages" variant="line" block><MessageSquare aria-hidden className="size-4" /> {t("Messages")}</ButtonLink>
        </div>
        <ButtonLink href="/customer/search?fav=1" variant="line" block>{t("Find your favourite workers")}</ButtonLink>
        <Account />
      </Page>
    </NeedLogin>
  );
}
