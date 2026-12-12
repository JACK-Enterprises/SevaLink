"use client";

import { useSession, homeFor } from "@/lib/session";
import type { Role } from "@shared/types";
import { ButtonLink, Card, Loading } from "./ui";

/** Shows the screen only to the right kind of account. The server checks this again. */
export function NeedLogin({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { ready, me } = useSession();
  if (!ready) return <Loading />;
  if (me && (!role || me.role === role)) return <>{children}</>;
  return (
    <div className="mx-auto w-full max-w-md p-4 pt-10">
      <Card className="space-y-3">
        <h1 className="text-2xl font-extrabold">{me ? "This screen is for another account" : "Log in to continue"}</h1>
        <p className="text-ink-2">{me ? `You are logged in as a ${me.role}.` : "Use your mobile number and password."}</p>
        {me ? (
          <ButtonLink href={homeFor(me.role)} block>Go to my screens</ButtonLink>
        ) : (
          <>
            <ButtonLink href={`/login${role ? `?role=${role}` : ""}`} size="lg" block>Log in</ButtonLink>
            {role !== "admin" && <ButtonLink href={`/register?role=${role ?? "customer"}`} variant="line" block>Create an account</ButtonLink>}
          </>
        )}
      </Card>
    </div>
  );
}
