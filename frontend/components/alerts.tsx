"use client";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { api, isDemoSite, useAction } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { Button, Card, ErrorNote } from "./ui";

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function registration() {
  await navigator.serviceWorker.register(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/sw.js`);
  return navigator.serviceWorker.ready;
}

/** Turns phone notifications on or off for this device. */
export function PhoneAlerts() {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on">("loading");
  const action = useAction();
  const t = useT();

  useEffect(() => {
    if (isDemoSite || !("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported");
    registration()
      .then((r) => r.pushManager.getSubscription())
      .then((s) => setState(s && Notification.permission === "granted" ? "on" : "off"))
      .catch(() => setState("unsupported"));
  }, []);

  const turnOn = () =>
    action.run(async () => {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked. Allow them in your browser settings, then try again.");
      const { key } = await api<{ key: string }>("push");
      const reg = await registration();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
      await api("push", { endpoint: sub.endpoint });
      setState("on");
    });

  const turnOff = () =>
    action.run(async () => {
      await stopAlerts();
      setState("off");
    });

  if (state === "loading" || state === "unsupported") return null;
  return (
    <Card className="flex flex-wrap items-center gap-3">
      <BellRing aria-hidden className="size-6 shrink-0" />
      <p className="min-w-40 flex-1 font-semibold">{t(state === "on" ? "Phone alerts are on for this device." : "Get an alert on this device when something happens.")}</p>
      <Button size="sm" variant={state === "on" ? "line" : "brand"} disabled={action.busy} onClick={state === "on" ? turnOff : turnOn}>
        {t(state === "on" ? "Turn off" : "Turn on")}
      </Button>
      {action.error && <ErrorNote>{action.error}</ErrorNote>}
    </Card>
  );
}

/** Also used on log out, so the next person on this phone does not get your alerts. */
export async function stopAlerts() {
  if (isDemoSite || !("serviceWorker" in navigator)) return;
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription();
  if (!sub) return;
  await api("push", { endpoint: sub.endpoint, off: true });
  await sub.unsubscribe();
}
