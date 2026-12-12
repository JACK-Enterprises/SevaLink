"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/brand";
import { LocationButton, type Spot } from "@/components/location";
import { OtpInput } from "@/components/otp-input";
import { Button, ErrorNote, Field, cx, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";

export default function Register() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

const empty = { name: "", phone: "", email: "", password: "", address: "", city: "", pin: "" };

function RegisterForm() {
  const [role, setRole] = useState(useSearchParams().get("role") === "worker" ? "worker" : "customer");
  const [form, setForm] = useState(empty);
  const [spot, setSpot] = useState<Spot>(null);
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const [code, setCode] = useState("");
  const action = useAction();
  const phoneOk = /^[6-9]\d{9}$/.test(form.phone);
  const set = (key: keyof typeof empty, digits = false) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = digits ? e.target.value.replace(/\D/g, "") : e.target.value;
    setForm((f) => ({ ...f, [key]: v }));
  };

  const sendCode = () =>
    action.run(async () => {
      const res = await api<{ demoCode?: string }>("auth/otp", { phone: form.phone, purpose: "register" });
      setDemoCode(res.demoCode ?? "");
      setSent(true);
      setCode("");
    });

  const create = () =>
    action.run(async () => {
      await api("auth/register", { ...form, ...spot, role, code });
      location.assign(role === "worker" ? "/worker/profile" : "/customer");
    });

  return (
    <div className="flex min-h-dvh flex-col bg-brand sm:py-8">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <h1 className="mt-8 text-4xl leading-none font-extrabold tracking-[-0.043em]">{sent ? "Enter the code" : "Create your account"}</h1>

        {!sent ? (
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); sendCode(); }}>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">I want to</legend>
              <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-ink p-1">
                {[["customer", "Book a worker"], ["worker", "Find work"]].map(([id, label]) => (
                  <label key={id} className={cx("grid h-11 cursor-pointer place-items-center rounded-full border-2 font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", role === id ? "border-ink bg-brand" : "border-transparent")}>
                    <input type="radio" name="role" className="sr-only" checked={role === id} onChange={() => setRole(id)} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Full name"><input required maxLength={60} autoComplete="name" className={inputClass} value={form.name} onChange={set("name")} /></Field>
            <Field label="Mobile number" hint={form.phone.length === 10 && !phoneOk ? "Indian mobile numbers start with 6, 7, 8 or 9." : "We check it with a one-time code."}>
              <span className="flex gap-2">
                <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
                <input required className={cx(inputClass, "tabular text-lg")} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={form.phone} onChange={set("phone", true)} />
              </span>
            </Field>
            <Field label={role === "worker" ? "Email address" : "Email address (optional)"}>
              <input type="email" required={role === "worker"} autoComplete="email" className={inputClass} value={form.email} onChange={set("email")} />
            </Field>
            <Field label="Password" hint="At least 8 letters or numbers.">
              <input type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.password} onChange={set("password")} />
            </Field>
            <Field label="Address"><input required maxLength={200} autoComplete="street-address" className={inputClass} value={form.address} onChange={set("address")} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="City"><input required maxLength={60} autoComplete="address-level2" className={inputClass} value={form.city} onChange={set("city")} /></Field>
              <Field label="PIN code"><input required inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} className={inputClass} value={form.pin} onChange={set("pin", true)} /></Field>
            </div>
            <LocationButton value={spot} onChange={setSpot} />
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || !phoneOk}>Send code</Button>
          </form>
        ) : (
          <form className="mt-3 space-y-5" onSubmit={(e) => { e.preventDefault(); create(); }}>
            <p className="text-ink-2">For +91 {form.phone}. <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => setSent(false)}>Change details</button></p>
            <p className="rounded-control border-2 border-ink bg-brand-tint p-3 text-sm">
              {demoCode ? <>Test mode: no SMS is sent yet. Your code is <b className="tabular text-base">{demoCode}</b></> : "We sent a 6-digit code to your phone by SMS. It works for 5 minutes."}
            </p>
            <OtpInput value={code} onChange={setCode} label="6-digit code" />
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || code.length < 6}>Create account</Button>
          </form>
        )}
        <p className="mt-6 text-sm text-ink-2">Already have an account? <Link href="/login" className="font-bold text-ink underline underline-offset-4">Log in</Link></p>
      </main>
    </div>
  );
}
