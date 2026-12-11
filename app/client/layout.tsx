"use client";

import { CalendarCheck, House, MessageCircle, Search, UserRound } from "lucide-react";
import { AppShell } from "@/components/shell";

const nav = [
  { href: "/client", label: "Home", icon: House },
  { href: "/client/search", label: "Find", icon: Search },
  { href: "/client/chat", label: "Chat", icon: MessageCircle },
  { href: "/client/bookings", label: "My jobs", icon: CalendarCheck },
  { href: "/client/account", label: "Me", icon: UserRound },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell home="/client" nav={nav}>{children}</AppShell>;
}
