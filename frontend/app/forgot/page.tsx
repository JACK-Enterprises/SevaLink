"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/brand";
import { OtpInput } from "@/components/otp-input";
import { Button, ButtonLink, ErrorNote, Field, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function Forgot() {
  const { mode } = useSession();
  const [step, setStep] = useState<"phone" | "code" | "done">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const action = useAction();

  const send = async () => {
    if (await action.run(() => api("auth/otp", { phone, purpose: "reset" }))) setStep("code");
  };
  const save = async () => {
    if (await action.run(() => api("auth/reset", { phone, code, password }))) setStep("done");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 sm:my-auto sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <h1 className="mt-8 text-4xl leading-none font-extrabold tracking-[-0.043em]">{step === "done" ? "Password changed" : "Forgot password"}</h1>

        {step === "phone" && (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Field label="Mobile number on your account">
              <span className="flex gap-2">
                <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
                <input required className={`${inputClass} tabular text-lg`} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit number" />
              </span>
            </Field>
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || phone.length < 10}>Send code</Button>
          </form>
        )}

        {step === "code" && (
          <form className="mt-3 space-y-5" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <p className="text-ink-2">If +91 {phone} has an account, a code is on its way. <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => { setStep("phone"); setCode(""); }}>Change number</button></p>
            {!mode.sms && <p className="rounded-control border-2 border-ink bg-brand-tint p-3 text-sm">Test mode: no SMS is sent yet. The code is printed in the window where the server is running.</p>}
            <OtpInput value={code} onChange={setCode} label="6-digit code" />
            <Field label="New password" hint="At least 8 letters or numbers.">
              <input type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || code.length < 6 || password.length < 8}>Change password</Button>
          </form>
        )}

        {step === "done" ? (
          <>
            <p className="mt-4 text-ink-2">Log in with your new password.</p>
            <ButtonLink href="/login" block className="mt-6">Log in</ButtonLink>
          </>
        ) : (
          <p className="mt-6 text-sm text-ink-2">Remembered it? <Link href="/login" className="font-bold text-ink underline underline-offset-4">Log in</Link></p>
        )}
      </main>
    </div>
  );
}
