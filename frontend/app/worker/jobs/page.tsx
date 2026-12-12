"use client";

import { BookingList } from "@/components/booking-list";
import { Page } from "@/components/shell";

export default function Jobs() {
  return (
    <Page title="Your jobs" back="/worker">
      <BookingList side="worker" />
    </Page>
  );
}
