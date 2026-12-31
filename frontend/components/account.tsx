"use client";

import { useState } from "react";
import { Bell, Languages } from "lucide-react";
import { api, useAction } from "@/lib/api";
import { LanguagePicker, useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { LocationButton, type Spot } from "./location";
import { PhotoButton, shrink } from "./photos";
import { Avatar, Button, ButtonLink, Card, ErrorNote, Field, PasswordInput, inputClass } from "./ui";

/** Own details, photo, password, language and log out. Shown to every kind of account. */
export function Account() {
  const { me, refresh, logout } = useSession();
  const t = useT();
  const [form, setForm] = useState({ name: me!.name, email: me!.email, address: me!.address, city: me!.city, pin: me!.pin });
  const [spot, setSpot] = useState<Spot>(null);
  const [saved, setSaved] = useState(false);
  const profile = useAction();
  const photo = useAction();
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };
  const staff = me!.role === "admin";

  return (
    <>
      <Card className="flex items-center gap-3">
        <Avatar name={me!.name} photoId={me!.photoId} size={64} />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{me!.name}</p>
          <p className="tabular text-ink-2">+91 {me!.phone}</p>
        </div>
      </Card>
      {!staff && (
        <>
          <PhotoButton label={t(me!.photoId ? "Change profile photo" : "Add profile photo")} onPick={([file]) =>
            photo.run(async () => {
              await api("files", { kind: "photo", data: await shrink(file, 600) });
              refresh();
            })} />
          {photo.error && <ErrorNote>{photo.error}</ErrorNote>}
        </>
      )}

      {!staff && (
        <Card className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Languages aria-hidden className="size-5" /> {t("App language")}</h2>
          <LanguagePicker />
          <ButtonLink href="/notifications" variant="line" block><Bell aria-hidden className="size-4" /> {t("Notification settings")}</ButtonLink>
        </Card>
      )}

      <Card>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          if (await profile.run(() => api("me", { ...form, ...spot }))) {
            setSaved(true);
            refresh();
          }
        }}>
          <h2 className="text-lg font-bold">{t("Your details")}</h2>
          <Field label={t("Full name")}><input required maxLength={60} className={inputClass} value={form.name} onChange={set("name")} /></Field>
          <Field label={t(me!.role === "worker" ? "Email address" : "Email address (optional)")}><input type="email" required={me!.role === "worker"} maxLength={120} className={inputClass} value={form.email} onChange={set("email")} /></Field>
          {!staff && (
            <>
              <Field label={t("Address")}><input required maxLength={200} className={inputClass} value={form.address} onChange={set("address")} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label={t("City")}><input required maxLength={60} className={inputClass} value={form.city} onChange={set("city")} /></Field>
                <Field label={t("PIN code")}><input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} className={inputClass} value={form.pin} onChange={set("pin")} /></Field>
              </div>
              <LocationButton value={spot ?? (me!.lat != null ? { lat: me!.lat, lng: me!.lng! } : null)} onChange={(v) => { setSpot(v); setSaved(false); }} />
            </>
          )}
          {profile.error && <ErrorNote>{profile.error}</ErrorNote>}
          <Button type="submit" block disabled={profile.busy}>{t(saved ? "Saved" : "Save details")}</Button>
        </form>
      </Card>

      <Password />
      <Button variant="danger" block onClick={logout}>{t("Log out")}</Button>
    </>
  );
}

function Password() {
  const action = useAction();
  const t = useT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [done, setDone] = useState(false);
  return (
    <Card>
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        if (await action.run(() => api("me/password", { current, next }))) {
          setDone(true);
          setCurrent("");
          setNext("");
        }
      }}>
        <h2 className="text-lg font-bold">{t("Change password")}</h2>
        <Field label={t("Current password")}><PasswordInput autoComplete="current-password" value={current} onChange={setCurrent} /></Field>
        <Field label={t("New password")} hint={t("At least 8 letters or numbers.")}><PasswordInput autoComplete="new-password" minLength={8} value={next} onChange={(v) => { setNext(v); setDone(false); }} /></Field>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        {done && <p role="status" className="font-semibold text-good">{t("Password changed.")}</p>}
        <Button type="submit" variant="line" block disabled={action.busy}>{t("Change password")}</Button>
      </form>
    </Card>
  );
}
