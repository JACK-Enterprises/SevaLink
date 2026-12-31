"use client";

import { useT } from "@/lib/i18n";
import { useSession, homeFor } from "@/lib/session";
import type { Role } from "@shared/types";
import { ButtonLink, Card, Loading } from "./ui";

const already: Record<Role, string> = {
  customer: "You are logged in as a customer.",
  worker: "You are logged in as a worker.",
  admin: "You are logged in as an admin.",
};

/** Shows the screen only to the right kind of account. The server checks this again. */
export function NeedLogin({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { ready, me } = useSession();
  const t = useT();
  if (!ready) return <Loading />;
  if (me && (!role || me.role === role)) return <>{children}</>;
  return (
    <div className="mx-auto w-full max-w-md p-4 pt-10">
      <Card className="space-y-3">
        <h1 className="text-2xl font-extrabold">{t(me ? "This screen is for another account" : "Log in to continue")}</h1>
        <p className="text-ink-2">{t(me ? already[me.role] : "Use your mobile number and password.")}</p>
        {me ? (
          <ButtonLink href={homeFor(me.role)} block>{t("Go to my screens")}</ButtonLink>
        ) : (
          <>
            <ButtonLink href={`/login${role ? `?role=${role}` : ""}`} size="lg" block>{t("Log in")}</ButtonLink>
            {role !== "admin" && <ButtonLink href={`/register?role=${role ?? "customer"}`} variant="line" block>{t("Create an account")}</ButtonLink>}
          </>
        )}
      </Card>
    </div>
  );
}
