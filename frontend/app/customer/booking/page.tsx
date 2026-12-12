"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BookingView } from "@/components/booking-view";
import { NeedLogin } from "@/components/need-login";

export default function Page() {
  return (
    <Suspense>
      <NeedLogin role="customer">
        <One />
      </NeedLogin>
    </Suspense>
  );
}

function One() {
  return <BookingView id={useSearchParams().get("id") ?? ""} side="customer" />;
}
