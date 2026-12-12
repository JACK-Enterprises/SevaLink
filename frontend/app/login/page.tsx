"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand";
import { Button, ButtonLink, ErrorNote, Field, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { homeFor } from "@/lib/session";
import type { User } from "@shared/types";

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const role = useSearchParams().get("role") === "worker" ? "worker" : "customer";
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const action = useAction();

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 sm:my-auto sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <h1 className="mt-8 text-4xl leading-none font-extrabold tracking-[-0.043em]">Log in</h1>
        <form className="mt-6 space-y-5" onSubmit={async (e) => {
          e.preventDefault();
          await action.run(async () => {
            await api("auth/login", { phone, password });
            const { user } = await api<{ user: User }>("me");
            location.assign(homeFor(user.role));
          });
        }}>
          <Field label="Mobile number">
            <span className="flex gap-2">
              <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
              <input required className={`${inputClass} tabular text-lg`} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit number" />
            </span>
          </Field>
          <Field label="Password">
            <input required type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {action.error && <ErrorNote>{action.error}</ErrorNote>}
          <Button type="submit" size="lg" block disabled={action.busy || phone.length < 10 || !password}>{action.busy ? "Checking…" : "Log in"}</Button>
          <Link href="/forgot" className="block py-1 text-center font-semibold underline underline-offset-4">Forgot your password?</Link>
        </form>
        <p className="mt-8 mb-2 font-bold">New here?</p>
        <ButtonLink href={`/register?role=${role}`} variant="line" block>Create an account</ButtonLink>
      </main>
    </div>
  );
}
