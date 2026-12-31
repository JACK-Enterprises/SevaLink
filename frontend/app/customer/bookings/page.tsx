"use client";

import { BookingList } from "@/components/booking-list";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";
import { useT } from "@/lib/i18n";

export default function Bookings() {
  const t = useT();
  return (
    <NeedLogin role="customer">
      <Page title={t("My bookings")} back="/customer">
        <BookingList side="customer" />
      </Page>
    </NeedLogin>
  );
}
