"use client";

import { BookingList } from "@/components/booking-list";
import { Page } from "@/components/shell";
import { useT } from "@/lib/i18n";

export default function BookingListScreen() {
  const t = useT();
  return (
    <Page title={t("Your jobs")} back="/worker">
      <BookingList side="worker" />
    </Page>
  );
}
