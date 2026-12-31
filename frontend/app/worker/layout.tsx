"use client";

import { Briefcase, House, IndianRupee, UserRound, Wrench } from "lucide-react";
import { NeedLogin } from "@/components/need-login";
import { AppShell } from "@/components/shell";

const nav = [
  { href: "/worker", label: "Home", icon: House },
  { href: "/worker/jobs", label: "Jobs", icon: Briefcase, also: ["/worker/job"] },
  { href: "/worker/earnings", label: "Earnings", icon: IndianRupee },
  { href: "/worker/profile", label: "Profile", icon: Wrench },
  { href: "/worker/account", label: "Account", icon: UserRound },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell home="/worker" nav={nav} side="Worker">
      <NeedLogin role="worker">{children}</NeedLogin>
    </AppShell>
  );
}
