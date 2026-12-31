"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand";
import { OtpInput } from "@/components/otp-input";
import { Button, ButtonLink, ErrorNote, Field, PasswordInput, cx, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { LanguagePicker, useT } from "@/lib/i18n";
import { homeFor, useSession } from "@/lib/session";
import type { User } from "@shared/types";

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [role, setRole] = useState(useSearchParams().get("role") === "worker" ? "worker" : "customer");
  const { mode } = useSession();
  const t = useT();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  // Logging in with a texted code is offered only when text messages really go out.
  const [byCode, setByCode] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const action = useAction();

  const enter = async () => {
    const { user } = await api<{ user: User }>("me");
    location.assign(homeFor(user.role));
  };
  const submit = () =>
    action.run(async () => {
      if (!byCode) {
        await api("auth/login", { phone, password });
        await enter();
      } else if (!sent) {
        await api("auth/otp", { phone, purpose: "login" });
        setSent(true);
      } else {
        await api("auth/code-login", { phone, code });
        await enter();
      }
    });

  return (
    <div className="flex min-h-dvh flex-col bg-navy sm:py-8">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 sm:my-auto sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <LanguagePicker className="mt-5" />
        <h1 className="mt-6 text-4xl leading-none font-extrabold tracking-[-0.043em]">{t("Log in")}</h1>
        <div role="group" aria-label={t("I am a")} className="mt-5 grid grid-cols-2 gap-1 rounded-full border-2 border-ink p-1">
          {[["customer", "Customer"], ["worker", "Worker"]].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={role === id} onClick={() => setRole(id)}
              className={cx("flex min-h-11 items-center justify-center gap-1 rounded-full border-2 px-1 text-center text-sm leading-tight font-bold", role === id ? "border-ink bg-brand" : "border-transparent")}>
              {role === id && <Check aria-hidden className="size-4 shrink-0" />} {t(label)}
            </button>
          ))}
        </div>
        <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Field label={t("Mobile number")}>
            <span className="flex gap-2">
              <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
              <input required className={`${inputClass} tabular min-w-0 text-lg`} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone}
                onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "")); setSent(false); }} placeholder={t("10-digit number")} />
            </span>
          </Field>
          {!byCode && <Field label={t("Password")}><PasswordInput autoComplete="current-password" value={password} onChange={setPassword} /></Field>}
          {byCode && sent && (
            <>
              <p role="status" className="text-sm text-ink-2">{t("If +91 {phone} has an account, a code is on its way.", { phone })}</p>
              <OtpInput value={code} onChange={setCode} label={t("6-digit code")} />
            </>
          )}
          {action.error && <ErrorNote>{action.error}</ErrorNote>}
          <Button type="submit" size="lg" block disabled={action.busy || phone.length < 10 || (!byCode && !password) || (byCode && sent && code.length < 6)}>
            {t(action.busy ? "Checking…" : byCode && !sent ? "Send code" : "Log in")}
          </Button>
          {mode.sms && (
            <button type="button" className="block w-full py-1 text-center font-semibold underline underline-offset-4" onClick={() => { setByCode(!byCode); setSent(false); setCode(""); }}>
              {t(byCode ? "Use my password instead" : "Log in with a code instead")}
            </button>
          )}
          <Link href="/forgot" className="block py-1 text-center font-semibold underline underline-offset-4">{t("Forgot your password?")}</Link>
        </form>
        <p className="mt-8 mb-2 font-bold">{t("New here?")}</p>
        <ButtonLink href={`/register?role=${role}`} variant="line" block>{t(role === "worker" ? "Create a worker account" : "Create a customer account")}</ButtonLink>
      </main>
    </div>
  );
}
