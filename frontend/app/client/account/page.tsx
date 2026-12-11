"use client";

import { Account } from "@/components/account";
import { Page } from "@/components/shell";
import { useDemo } from "@/lib/store";

export default function ClientAccount() {
  const { stage } = useDemo();
  return (
    <Page title="Me" back="/client">
      <Account name="Priya Nair" jobOpen={stage !== "negotiating" && stage !== "completed"} />
    </Page>
  );
}
