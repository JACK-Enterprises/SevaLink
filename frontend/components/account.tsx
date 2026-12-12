"use client";

import { useState } from "react";
import { api, useAction } from "@/lib/api";
import { useSession } from "@/lib/session";
import { LocationButton, type Spot } from "./location";
import { PhotoButton, shrink } from "./photos";
import { Avatar, Button, Card, ErrorNote, Field, inputClass } from "./ui";

/** Own details, photo, password and log out. Shown to every kind of account. */
export function Account() {
  const { me, refresh, logout } = useSession();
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
          <PhotoButton label={me!.photoId ? "Change profile photo" : "Add profile photo"} onPick={([file]) =>
            photo.run(async () => {
              await api("files", { kind: "photo", data: await shrink(file, 600) });
              refresh();
            })} />
          {photo.error && <ErrorNote>{photo.error}</ErrorNote>}
        </>
      )}

      <Card>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          if (await profile.run(() => api("me", { ...form, ...spot }))) {
            setSaved(true);
            refresh();
          }
        }}>
          <h2 className="text-lg font-bold">Your details</h2>
          <Field label="Full name"><input required className={inputClass} value={form.name} onChange={set("name")} /></Field>
          <Field label={me!.role === "worker" ? "Email address" : "Email address (optional)"}><input type="email" className={inputClass} value={form.email} onChange={set("email")} /></Field>
          {!staff && (
            <>
              <Field label="Address"><input required className={inputClass} value={form.address} onChange={set("address")} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="City"><input required className={inputClass} value={form.city} onChange={set("city")} /></Field>
                <Field label="PIN code"><input required inputMode="numeric" maxLength={6} className={inputClass} value={form.pin} onChange={set("pin")} /></Field>
              </div>
              <LocationButton value={spot ?? (me!.lat != null ? { lat: me!.lat, lng: me!.lng! } : null)} onChange={(v) => { setSpot(v); setSaved(false); }} />
            </>
          )}
          {profile.error && <ErrorNote>{profile.error}</ErrorNote>}
          <Button type="submit" block disabled={profile.busy}>{saved ? "Saved" : "Save details"}</Button>
        </form>
      </Card>

      <Password />
      <Button variant="line" block onClick={logout}>Log out</Button>
    </>
  );
}

function Password() {
  const action = useAction();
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
        <h2 className="text-lg font-bold">Change password</h2>
        <Field label="Current password"><input type="password" required autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} /></Field>
        <Field label="New password" hint="At least 8 letters or numbers."><input type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={next} onChange={(e) => { setNext(e.target.value); setDone(false); }} /></Field>
        {action.error && <ErrorNote>{action.error}</ErrorNote>}
        {done && <p role="status" className="font-semibold text-good">Password changed.</p>}
        <Button type="submit" variant="line" block disabled={action.busy}>Change password</Button>
      </form>
    </Card>
  );
}
