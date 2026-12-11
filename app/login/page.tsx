"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand";
import { OtpInput } from "@/components/otp-input";
import { Button, ButtonLink, Field, cx, inputClass } from "@/components/ui";

export default function Login() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const [role, setRole] = useState(useSearchParams().get("role") === "worker" ? "worker" : "client");
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const phoneOk = /^[6-9]\d{9}$/.test(phone);

  return (
    <div className="flex min-h-dvh flex-col bg-brand">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 sm:my-auto sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <h1 className="mt-8 text-4xl leading-none font-extrabold tracking-[-0.043em]">{sent ? "Enter the code" : "Log in or sign up"}</h1>

        {!sent ? (
          <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); if (phoneOk) setSent(true); }}>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">I want to</legend>
              <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-ink p-1">
                {[["client", "Book a worker"], ["worker", "Find work"]].map(([id, label]) => (
                  <label key={id} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", role === id ? "border-ink bg-brand" : "border-transparent")}>
                    <input type="radio" name="role" className="sr-only" checked={role === id} onChange={() => setRole(id)} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Mobile number" hint={phone.length === 10 && !phoneOk ? "Indian mobile numbers start with 6, 7, 8 or 9." : "We send a one-time code by SMS."}>
              <span className="flex gap-2">
                <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
                <input className={cx(inputClass, "tabular text-lg")} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit number" />
              </span>
            </Field>
            <Button type="submit" size="lg" block disabled={!phoneOk}>Send code</Button>
          </form>
        ) : (
          <form className="mt-3 space-y-5" onSubmit={(e) => { e.preventDefault(); router.push(`/verify?role=${role}`); }}>
            <p className="text-ink-2">Sent to +91 {phone}. <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => setSent(false)}>Change number</button></p>
            <OtpInput value={code} onChange={setCode} label="6-digit login code" />
            <p className="text-sm text-ink-2">Demo: no SMS is sent. Type any 6 digits.</p>
            <Button type="submit" size="lg" block disabled={code.length < 6}>Verify and continue</Button>
          </form>
        )}
        <p className="mt-6 text-sm text-ink-2">By continuing you agree to the Terms and Privacy Policy.</p>
        <ButtonLink href="/screens" variant="line" size="sm" className="mt-4">Skip to all screens</ButtonLink>
      </main>
    </div>
  );
}
