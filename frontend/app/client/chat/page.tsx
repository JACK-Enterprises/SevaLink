"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Chat } from "@/components/chat";

export default function ClientChat() {
  return (
    <Chat me="client" peer="Ramesh Kumar" back={
      <Link href="/client" aria-label="Back" className="grid size-10 place-items-center rounded-full hover:bg-ground"><ArrowLeft aria-hidden className="size-5" /></Link>
    } />
  );
}
