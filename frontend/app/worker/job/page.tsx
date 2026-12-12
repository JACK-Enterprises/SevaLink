"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BookingView } from "@/components/booking-view";

export default function Page() {
  return (
    <Suspense>
      <One />
    </Suspense>
  );
}

function One() {
  return <BookingView id={useSearchParams().get("id") ?? ""} side="worker" />;
}
