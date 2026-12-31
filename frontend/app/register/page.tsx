"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand";
import { LocationButton, type Spot } from "@/components/location";
import { OtpInput } from "@/components/otp-input";
import { PhotoButton, shrink } from "@/components/photos";
import { Button, ErrorNote, Field, PasswordInput, cx, inputClass } from "@/components/ui";
import { api, useAction } from "@/lib/api";
import { LanguagePicker, useT } from "@/lib/i18n";

export default function Register() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

const empty = { name: "", phone: "", email: "", password: "", address: "", city: "", pin: "", idNumber: "" };

function RegisterForm() {
  const [role, setRole] = useState(useSearchParams().get("role") === "worker" ? "worker" : "customer");
  const t = useT();
  const [form, setForm] = useState(empty);
  const [spot, setSpot] = useState<Spot>(null);
  const [photo, setPhoto] = useState("");
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const [code, setCode] = useState("");
  const action = useAction();
  const picture = useAction();
  const phoneOk = /^[6-9]\d{9}$/.test(form.phone);
  const idOk = role === "worker" || !form.idNumber || form.idNumber.length === 12;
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
      const { idNumber, ...details } = form;
      // Only the last 4 digits of the ID leave this device.
      await api("auth/register", { ...details, ...spot, role, code, idLast4: idNumber.length === 12 ? idNumber.slice(-4) : "" });
      // The account exists now, so a photo that fails to upload can be added later.
      if (photo) await api("files", { kind: "photo", data: photo }).catch(() => {});
      location.assign(role === "worker" ? "/worker/profile" : "/customer");
    });

  return (
    <div className="flex min-h-dvh flex-col bg-navy sm:py-8">
      <main className="mx-auto w-full max-w-md flex-1 bg-white p-5 pb-10 sm:flex-none sm:rounded-card sm:border-2 sm:border-ink sm:p-8">
        <Logo />
        <LanguagePicker className="mt-5" />
        <h1 className="mt-6 text-4xl leading-none font-extrabold tracking-[-0.043em]">{t(sent ? "Enter the code" : "Create your account")}</h1>

        {!sent ? (
          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); sendCode(); }}>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">{t("I want to")}</legend>
              <div className="grid grid-cols-2 gap-1 rounded-full border-2 border-ink p-1">
                {[["customer", "Book a worker"], ["worker", "Find work"]].map(([id, label]) => (
                  <label key={id} className={cx("flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 px-2 text-center leading-tight font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", role === id ? "border-ink bg-brand" : "border-transparent")}>
                    <input type="radio" name="role" className="sr-only" checked={role === id} onChange={() => setRole(id)} />
                    {role === id && <Check aria-hidden className="size-4 shrink-0" />} {t(label)}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label={t("Full name")}><input required maxLength={60} autoComplete="name" className={inputClass} value={form.name} onChange={set("name")} /></Field>
            <Field label={t("Mobile number")} hint={t(form.phone.length === 10 && !phoneOk ? "Indian mobile numbers start with 6, 7, 8 or 9." : "We check it with a one-time code.")}>
              <span className="flex gap-2">
                <span className="grid h-12 place-items-center rounded-lg border-2 border-ink bg-ground px-3 font-bold">+91</span>
                <input required className={cx(inputClass, "tabular min-w-0 text-lg")} inputMode="numeric" autoComplete="tel-national" maxLength={10} value={form.phone} onChange={set("phone", true)} />
              </span>
            </Field>
            <Field label={t(role === "worker" ? "Email address" : "Email address (optional)")}>
              <input type="email" required={role === "worker"} maxLength={120} autoComplete="email" className={inputClass} value={form.email} onChange={set("email")} />
            </Field>
            <Field label={t("Password")} hint={t("At least 8 letters or numbers.")}>
              <PasswordInput autoComplete="new-password" minLength={8} value={form.password} onChange={(password) => setForm((f) => ({ ...f, password }))} />
            </Field>
            <Field label={t("Address")}><input required maxLength={200} autoComplete="street-address" placeholder={t("House number and street")} className={inputClass} value={form.address} onChange={set("address")} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t("City")}><input required maxLength={60} autoComplete="address-level2" placeholder="Kandukur" className={inputClass} value={form.city} onChange={set("city")} /></Field>
              <Field label={t("PIN code")}><input required inputMode="numeric" autoComplete="postal-code" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="523105" className={inputClass} value={form.pin} onChange={set("pin", true)} /></Field>
            </div>
            {role === "customer" && (
              <Field label={t("Aadhaar number (optional)")} hint={t(idOk ? "Only the last 4 digits are kept." : "An Aadhaar number has 12 digits.")}>
                <input inputMode="numeric" maxLength={12} autoComplete="off" placeholder={t("12-digit ID")} className={cx(inputClass, "tabular")} value={form.idNumber} onChange={set("idNumber", true)} />
              </Field>
            )}
            <PhotoButton label={t(photo ? "Photo added. Change it" : "Add your photo (optional)")} onPick={([file]) => picture.run(async () => setPhoto(await shrink(file, 600)))} />
            {picture.error && <ErrorNote>{picture.error}</ErrorNote>}
            <LocationButton value={spot} onChange={setSpot} />
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || !phoneOk || !idOk}>{t("Send code")}</Button>
          </form>
        ) : (
          <form className="mt-3 space-y-5" onSubmit={(e) => { e.preventDefault(); create(); }}>
            <p className="text-ink-2">{t("For +91 {phone}.", { phone: form.phone })} <button type="button" className="font-semibold text-ink underline underline-offset-4" onClick={() => setSent(false)}>{t("Change details")}</button></p>
            <p className="rounded-control border-2 border-ink bg-brand-tint p-3 text-sm">
              {demoCode ? <>{t("Test mode: no SMS is sent yet. Your code is")} <b className="tabular text-base">{demoCode}</b></> : t("We sent a 6-digit code to your phone by SMS. It works for 5 minutes.")}
            </p>
            <OtpInput value={code} onChange={setCode} label={t("6-digit code")} />
            {action.error && <ErrorNote>{action.error}</ErrorNote>}
            <Button type="submit" size="lg" block disabled={action.busy || code.length < 6}>{t("Create account")}</Button>
          </form>
        )}
        <p className="mt-6 text-sm text-ink-2">{t("Already have an account?")} <Link href={`/login?role=${role}`} className="font-bold text-ink underline underline-offset-4">{t("Log in")}</Link></p>
      </main>
    </div>
  );
}
