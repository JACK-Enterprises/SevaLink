"use client";

import { CalendarCheck, House, Search, UserRound } from "lucide-react";
import { AppShell } from "@/components/shell";

const nav = [
  { href: "/customer", label: "Home", icon: House },
  { href: "/customer/search", label: "Find", icon: Search, also: ["/customer/worker", "/customer/book"] },
  { href: "/customer/bookings", label: "Bookings", icon: CalendarCheck, also: ["/customer/booking"] },
  { href: "/customer/account", label: "Account", icon: UserRound, also: ["/customer/wallet"] },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell home="/customer" nav={nav}>{children}</AppShell>;
}
