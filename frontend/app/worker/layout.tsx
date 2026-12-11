"use client";

import { Briefcase, House, IndianRupee, MessageCircle, UserRound } from "lucide-react";
import { AppShell } from "@/components/shell";

const nav = [
  { href: "/worker", label: "Home", icon: House },
  { href: "/worker/chat", label: "Chat", icon: MessageCircle },
  { href: "/worker/job", label: "My job", icon: Briefcase },
  { href: "/worker/earnings", label: "Earnings", icon: IndianRupee },
  { href: "/worker/profile", label: "Me", icon: UserRound },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell home="/worker" nav={nav} side="Worker">{children}</AppShell>;
}
