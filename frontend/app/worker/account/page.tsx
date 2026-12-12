"use client";

import { Account } from "@/components/account";
import { Page } from "@/components/shell";

export default function Me() {
  return (
    <Page title="Your account" back="/worker">
      <Account />
    </Page>
  );
}
