"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, CircleHelp, MessageSquare, type LucideIcon } from "lucide-react";
import { isDemoSite } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { Logo } from "./brand";
import { cx } from "./ui";

export type NavItem = { href: string; label: string; icon: LucideIcon; /** Other screens that belong to this tab. */ also?: string[] };

function IconLink({ href, label, count, icon: Icon, className }: { href: string; label: string; count: number; icon: LucideIcon; className?: string }) {
  return (
    <Link href={href} aria-label={label}
      className={cx("relative grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-ink hover:bg-brand-tint", className)}>
      <Icon aria-hidden className="size-5" />
      {count > 0 && <span className="tabular absolute -top-1.5 -right-1.5 min-w-5 rounded-full border-2 border-ink bg-bad px-1 text-center text-xs leading-4 font-bold text-white">{count > 9 ? "9+" : count}</span>}
    </Link>
  );
}

/**
 * Messages and notifications, each with its count of new items. With `quiet`, where the title
 * needs the room, messages show only when something is waiting.
 */
export function BellLink({ className, quiet }: { className?: string; quiet?: boolean }) {
  const { me, unread, messages } = useSession();
  const t = useT();
  if (!me) return null;
  return (
    <>
      {me.role !== "admin" && (!quiet || messages > 0) && (
        <IconLink href="/messages" icon={MessageSquare} count={messages} className={className}
          label={messages ? t("Messages, {n} new", { n: messages }) : t("Messages")} />
      )}
      <IconLink href="/notifications" icon={Bell} count={unread} className={className}
        label={unread ? t("Notifications, {n} new", { n: unread }) : t("Notifications")} />
    </>
  );
}

/** Phone: bottom tab bar. Desktop: top bar. Same destinations in both. */
export function AppShell({ home, nav, side, children }: { home: string; nav: NavItem[]; side?: string; children: React.ReactNode }) {
  const path = usePathname().replace(/(.)\/$/, "$1");
  const { me, problem } = useSession();
  const t = useT();
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  const active = (n: NavItem) => (n.href === home ? path === home : under(n.href)) || Boolean(n.also?.some(under));
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="sticky top-0 z-[1100] hidden bg-ground px-4 py-3 lg:block">
        <header className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 rounded-lg border-2 border-ink bg-white pr-2 pl-5">
          <Logo href={home} />
          {side && <span className="rounded-full border-2 border-ink bg-sky px-3 text-sm leading-6 font-bold">{t(side)}</span>}
          <nav aria-label="Main" className="ml-auto flex gap-1">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n) ? "page" : undefined}
                className={cx("flex h-11 items-center gap-2 rounded-full border-2 px-4 font-bold", active(n) ? "border-ink bg-brand" : "border-transparent hover:border-ink")}>
                <n.icon aria-hidden className="size-4.5" /> {t(n.label)}
              </Link>
            ))}
            <Link href="/help" className="flex h-11 items-center gap-2 rounded-full border-2 border-transparent px-4 font-bold hover:border-ink">
              <CircleHelp aria-hidden className="size-4.5" /> {t("Help")}
            </Link>
          </nav>
          <BellLink />
          {!me && <Link href="/login" className="flex h-11 items-center rounded-full border-2 border-ink bg-brand px-5 font-bold hover:bg-brand-press">{t("Log in")}</Link>}
        </header>
      </div>
      {/* Room below so the fixed tab bar never covers the last button. */}
      <main className="flex flex-1 flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {isDemoSite && <p className="border-b-2 border-ink bg-brand-tint px-4 py-2 text-center text-sm font-medium">{t("Public demo with sample workers. Sign-in and booking need the running app.")}</p>}
        {problem && <p role="alert" className="relative z-[1100] m-3 rounded-control border-2 border-ink bg-bad-tint p-3 font-bold text-bad">{t(problem)}</p>}
        {children}
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-[1100] grid border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n) ? "page" : undefined}
            className="flex h-[4.5rem] flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[0.72rem] leading-tight font-semibold">
            <span className={cx("grid h-8 w-14 max-w-full place-items-center rounded-full border-2", active(n) ? "border-ink bg-brand" : "border-transparent")}>
              <n.icon aria-hidden className="size-5" />
            </span>
            <span className={cx("line-clamp-2", active(n) ? "text-ink" : "text-ink-2")}>{t(n.label)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** A focused task screen: back button, title, one narrow column. */
export function Page({ title, back, action, wide, children }: { title: string; back?: string; action?: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  const t = useT();
  return (
    <div className={cx("mx-auto w-full flex-1 px-4 pb-8 lg:pt-4", wide ? "max-w-5xl" : "max-w-2xl")}>
      <div className="flex min-h-20 items-center gap-2 py-2 sm:gap-3">
        {back && (
          <Link href={back} aria-label={t("Back")} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-white hover:bg-brand-tint">
            <ArrowLeft aria-hidden className="size-5" />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 text-xl leading-tight font-extrabold [overflow-wrap:anywhere] sm:text-[1.75rem]">{title}</h1>
        {action}
        <BellLink className="lg:hidden" quiet />
        <Link href="/help" aria-label={t("Help: how LabourSathi works")} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-brand lg:hidden">
          <CircleHelp aria-hidden className="size-5" />
        </Link>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}
