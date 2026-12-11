"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Chat } from "@/components/chat";

export default function WorkerChat() {
  return (
    <Chat me="worker" peer="Priya Nair" back={
      <Link href="/worker" aria-label="Back" className="grid size-10 place-items-center rounded-full hover:bg-ground"><ArrowLeft aria-hidden className="size-5" /></Link>
    } />
  );
}
