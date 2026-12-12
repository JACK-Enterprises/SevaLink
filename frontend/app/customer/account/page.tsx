"use client";

import { Account } from "@/components/account";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";
import { ButtonLink } from "@/components/ui";

export default function Me() {
  return (
    <NeedLogin role="customer">
      <Page title="Your account" back="/customer">
        <ButtonLink href="/customer/search" variant="line" block>Find your favourite workers</ButtonLink>
        <Account />
      </Page>
    </NeedLogin>
  );
}
