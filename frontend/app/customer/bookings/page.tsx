"use client";

import { BookingList } from "@/components/booking-list";
import { NeedLogin } from "@/components/need-login";
import { Page } from "@/components/shell";

export default function Bookings() {
  return (
    <NeedLogin role="customer">
      <Page title="Your bookings" back="/customer">
        <BookingList side="customer" />
      </Page>
    </NeedLogin>
  );
}
