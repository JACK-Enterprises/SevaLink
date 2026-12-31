"use client";

import { MessageSquare } from "lucide-react";
import { Account } from "@/components/account";
import { Page } from "@/components/shell";
import { ButtonLink } from "@/components/ui";
import { useT } from "@/lib/i18n";

export default function AccountScreen() {
  const t = useT();
  return (
    <Page title={t("Your account")} back="/worker">
      <ButtonLink href="/messages" variant="line" block><MessageSquare aria-hidden className="size-4" /> {t("Messages")}</ButtonLink>
      <Account />
    </Page>
  );
}
