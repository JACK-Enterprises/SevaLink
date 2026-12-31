"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BadgeCheck, LayoutDashboard, ListChecks, Megaphone, Menu, ReceiptText, ScrollText, Scale, Settings, Shapes, Star, UsersRound } from "lucide-react";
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

// On a phone, these four sit on the bottom bar and the rest open from "More".
const main = ["/admin", "/admin/workers", "/admin/bookings", "/admin/problems"];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b-2 border-ink bg-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r-2 lg:border-b-0">
        <div className="flex min-h-16 flex-wrap items-center gap-2 px-4 py-2">
          <Logo href="/admin" size={28} />
          <span className="rounded-full border-2 border-ink bg-sky px-2 text-sm leading-6 font-bold">Admin</span>
          <BellLink className="ml-auto lg:hidden" />
        </div>
        <nav aria-label="Admin" className="hidden flex-col gap-1 px-3 pb-3 lg:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
              className={cx("flex h-11 items-center gap-3 rounded-full border-2 px-3 font-bold", active(n.href) ? "border-ink bg-brand" : "border-transparent hover:border-ink")}>
              <n.icon aria-hidden className="size-5" /> {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <nav aria-label="Admin sections" className="fixed inset-x-0 bottom-0 z-[1200] border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {more && (
          <ul id="more-sections" className="grid grid-cols-2 gap-2 border-b-2 border-ink p-3">
            {nav.filter((n) => !main.includes(n.href)).map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setMore(false)} aria-current={active(n.href) ? "page" : undefined}
                  className={cx("flex h-11 items-center gap-2 rounded-full border-2 border-ink px-3 text-sm font-bold", active(n.href) && "bg-brand")}>
                  <n.icon aria-hidden className="size-5" /> {n.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-5">
          {nav.filter((n) => main.includes(n.href)).map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMore(false)} aria-current={active(n.href) ? "page" : undefined}
              className={cx("flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold", active(n.href) ? "bg-brand" : "text-ink-2")}>
              <n.icon aria-hidden className="size-5" /> {n.label}
            </Link>
          ))}
          <button type="button" aria-expanded={more} aria-controls="more-sections" onClick={() => setMore(!more)}
            className={cx("flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold", more || !main.some(active) ? "bg-brand" : "text-ink-2")}>
            <Menu aria-hidden className="size-5" /> More
          </button>
        </div>
      </nav>
      <main className="min-w-0 space-y-4 p-4 pb-24 lg:p-8">
        <NeedLogin role="admin">{children}</NeedLogin>
      </main>
    </div>
  );
}
