"use client";

import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { Button } from "./ui";

export type Spot = { lat: number; lng: number } | null;

/** Asks the phone where it is. Nothing is tracked after this one reading. */
export function LocationButton({ value, onChange }: { value: Spot; onChange: (v: Spot) => void }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = () => {
    if (!navigator.geolocation) return setMessage("This phone cannot share its location.");
    setBusy(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBusy(false);
        onChange({ lat: p.coords.latitude, lng: p.coords.longitude });
      },
      () => {
        setBusy(false);
        setMessage("Location was not shared. Allow it in your browser and try again.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  return (
    <div>
      <Button variant="line" block disabled={busy} onClick={ask}>
        <LocateFixed aria-hidden className="size-4.5" />
        {busy ? "Finding you…" : value ? "Location added. Update it" : "Use my current location"}
      </Button>
      <p role="status" className="mt-1 text-sm text-ink-2">{message || (value ? "Saved with your details." : "Needed to show how near you are.")}</p>
    </div>
  );
}
