"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, LayoutDashboard, ReceiptText, Scale, Settings, UsersRound } from "lucide-react";
import { Logo } from "@/components/brand";
import { cx } from "@/components/ui";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/kyc", label: "ID checks", icon: BadgeCheck },
  { href: "/admin/disputes", label: "Problems", icon: Scale },
  { href: "/admin/users", label: "Users", icon: UsersRound },
  { href: "/admin/payments", label: "Payments", icon: ReceiptText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b-2 border-ink bg-white lg:sticky lg:top-0 lg:h-dvh lg:border-r-2 lg:border-b-0">
        <div className="flex h-16 items-center gap-2 px-4">
          <Logo href="/admin" />
          <span className="rounded-full border-2 border-ink bg-lavender px-3 text-sm leading-6 font-bold">Admin</span>
        </div>
        <nav aria-label="Admin" className="grid grid-cols-3 gap-1 px-3 pb-3 lg:flex lg:flex-col">
          {nav.map((n) => {
            const on = n.href === "/admin" ? path === n.href : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={cx("flex h-11 items-center justify-center gap-2 rounded-full border-2 px-2 text-sm font-bold lg:justify-start lg:gap-3 lg:px-3 lg:text-base", on ? "border-ink bg-brand" : "border-transparent hover:border-ink")}>
                <n.icon aria-hidden className="hidden size-5 sm:block" /> {n.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="min-w-0 space-y-4 p-4 lg:p-8">{children}</main>
    </div>
  );
}
