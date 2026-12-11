"use client";

import Link from "next/link";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui";
import { useDemo } from "@/lib/store";

const groups: [string, [string, string][]][] = [
  ["Public", [["/", "Landing"], ["/help", "Help: how it works"], ["/login", "Log in with your phone"], ["/verify?role=client", "Client ID check"], ["/verify?role=worker", "Worker ID check"]]],
  ["Client", [["/client", "Home with live map"], ["/client/search", "Search and filters"], ["/client/worker/ramesh", "Worker profile"], ["/client/request/ramesh", "Job request"], ["/client/chat", "Chat and bargaining"], ["/client/booking", "Pay and get the code"], ["/client/bookings", "My jobs"], ["/client/account", "Account and safety"]]],
  ["Worker", [["/worker", "Go online and requests"], ["/worker/chat", "Chat and offers"], ["/worker/job", "My job and code entry"], ["/worker/earnings", "Earnings and payouts"], ["/worker/profile", "Skills and portfolio"]]],
  ["Admin", [["/admin", "Dashboard"], ["/admin/kyc", "ID checks"], ["/admin/disputes", "Problems"], ["/admin/users", "Users"], ["/admin/payments", "Payment ledger"], ["/admin/settings", "Fees, categories, admins"]]],
];

export default function Screens() {
  const demo = useDemo();
  const tones = ["bg-brand", "bg-lavender", "bg-mustard", "bg-white"];
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <Logo />
      <h1 className="mt-8 text-5xl leading-none font-extrabold tracking-[-0.043em]">All screens</h1>
      <p className="mt-2 max-w-xl text-ink-2">
        Client and worker screens share one demo job. Open the client booking and the worker job in two tabs to run the whole flow.
      </p>
      <Button variant="line" className="mt-4" onClick={demo.reset}>Restart demo job</Button>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map(([name, links], i) => (
          <section key={name} className={`rounded-card border-2 border-ink p-5 ${tones[i]}`}>
            <h2 className="mb-2 text-2xl font-extrabold">{name}</h2>
            <ul>
              {links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="mb-2 block rounded-full border-2 border-ink bg-white px-4 py-2 text-sm font-bold hover:bg-ground">{label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
