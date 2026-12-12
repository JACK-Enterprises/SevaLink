"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, LayoutDashboard, ListChecks, Megaphone, ReceiptText, ScrollText, Scale, Settings, Shapes, Star, UsersRound } from "lucide-react";
import { Logo } from "@/components/brand";
import { NeedLogin } from "@/components/need-login";
import { BellLink } from "@/components/shell";
import { cx } from "@/components/ui";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/workers", label: "Approvals", icon: BadgeCheck },
  { href: "/admin/users", label: "Users", icon: UsersRound },
  { href: "/admin/bookings", label: "Bookings", icon: ListChecks },
  { href: "/admin/payments", label: "Payments", icon: ReceiptText },
  { href: "/admin/problems", label: "Problems", icon: Scale },
  { href: "/admin/categories", label: "Services", icon: Shapes },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/announcements", label: "News", icon: Megaphone },
  { href: "/admin/activity", label: "Activity", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b-2 border-ink bg-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r-2 lg:border-b-0">
        <div className="flex min-h-16 flex-wrap items-center gap-2 px-4 py-2">
          <Logo href="/admin" size={28} />
          <span className="rounded-full border-2 border-ink bg-lavender px-2 text-sm leading-6 font-bold">Admin</span>
          <BellLink className="ml-auto lg:hidden" />
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col">
          {nav.map((n) => {
            const on = n.href === "/admin" ? path === n.href : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={cx("flex h-11 shrink-0 items-center gap-2 rounded-full border-2 px-3 text-sm font-bold lg:gap-3 lg:text-base", on ? "border-ink bg-brand" : "border-transparent hover:border-ink")}>
                <n.icon aria-hidden className="size-5" /> {n.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="min-w-0 space-y-4 p-4 lg:p-8">
        <NeedLogin role="admin">{children}</NeedLogin>
      </main>
    </div>
  );
}
