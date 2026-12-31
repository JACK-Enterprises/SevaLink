"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, CircleX } from "lucide-react";
import { Logo } from "@/components/brand";
import { Avatar, Card, Loading, Row, Tag } from "@/components/ui";
import { useLoad } from "@/lib/api";
import { LanguagePicker, useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { WorkerDetail } from "@shared/types";

/** The page a worker's QR code opens. Anyone may see it; it shows no phone number or address. */
export default function Verify() {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <Logo href="/" size={32} />
        <LanguagePicker />
      </div>
      <Suspense>
        <Result />
      </Suspense>
    </main>
  );
}

function Result() {
  const t = useT();
  const id = useSearchParams().get("id") ?? "";
  const { categories } = useSession();
  const { data: w, error } = useLoad<WorkerDetail>(`worker?id=${encodeURIComponent(id)}`);
  if (!w && !error) return <Loading />;
  if (!w)
    return (
      <Card className="bg-bad-tint text-center">
        <CircleX aria-hidden className="mx-auto size-14 text-bad" />
        <h1 className="mt-2 text-2xl font-extrabold">{t("Not a verified worker")}</h1>
        <p>{t("LabourSathi has no approved worker for this code. Do not rely on it.")}</p>
      </Card>
    );
  return (
    <>
      <Card className="text-center">
        <BadgeCheck aria-hidden className="mx-auto size-14 text-good" />
        <h1 className="mt-1 text-2xl font-extrabold">{t("Verified LabourSathi worker")}</h1>
        <div className="mt-4 flex justify-center"><Avatar name={w.name} photoId={w.photoId} size={112} /></div>
        <p className="mt-2 text-xl font-bold">{w.name}</p>
        <p className="text-ink-2">{w.city}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {w.badges.address && <Tag tone="good">{t("Address checked")}</Tag>}
          {w.badges.skills && <Tag tone="good">{t("Skills checked")}</Tag>}
          {w.badges.police && <Tag tone="good">{t("Police check")}</Tag>}
        </div>
        <div className="mt-3 text-left">
          <Row label={t("Services")} value={w.rates.map((r) => t(categories.find((c) => c.id === r.categoryId)?.name ?? "Service")).join(", ")} />
          <Row label={t("Jobs done here")} value={w.jobs} />
        </div>
      </Card>
      <p className="text-center text-sm">{t("Check that the photo matches the person at your door.")}</p>
      <Link href={`/customer/worker?id=${w.id}`} className="block text-center font-bold underline">{t("See the full profile")}</Link>
    </>
  );
}
