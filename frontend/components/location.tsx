"use client";

import { useCallback, useEffect, useState } from "react";
import { LocateFixed } from "lucide-react";
import { useT } from "@/lib/i18n";
import { LiveMap } from "./map";
import { Button } from "./ui";

export type Spot = { lat: number; lng: number } | null;
export type Fix = { lat: number; lng: number; accuracy: number };

const why: Record<number, string> = {
  1: "Location is blocked. Allow it for this site in your browser settings, then try again.",
  2: "Your device could not work out where it is. Turn on location (GPS) and try again.",
  3: "Finding you took too long. Try again.",
};

/** One reading from the device. Browsers allow this only on https:// or on this computer. */
export const readLocation = () =>
  new Promise<Fix>((resolve, reject) => {
    if (!window.isSecureContext) return reject(new Error("Location works only when the app is opened with https:// or as localhost."));
    if (!navigator.geolocation) return reject(new Error("This device cannot share its location."));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => reject(new Error(why[e.code] ?? why[2])),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  });

export const about = (metres: number) => (metres < 1000 ? `${metres} m` : `${Math.round(metres / 100) / 10} km`);

/** Where the person is now. Asks as soon as the screen opens, and again with locate(). */
export function useHere() {
  const [here, setHere] = useState<Fix | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(true);
  const locate = useCallback(async () => {
    setBusy(true);
    setProblem("");
    try {
      setHere(await readLocation());
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    locate();
  }, [locate]);
  return { here, problem, busy, locate };
}

/** Saves the current place with a form, and shows it on a map so it can be checked. */
export function LocationButton({ value, onChange }: { value: Spot; onChange: (v: Spot) => void }) {
  const [problem, setProblem] = useState("");
  const [accuracy, setAccuracy] = useState<number>();
  const [busy, setBusy] = useState(false);
  const t = useT();
  const ask = async () => {
    setBusy(true);
    setProblem("");
    setAccuracy(undefined);
    try {
      const fix = await readLocation();
      onChange({ lat: fix.lat, lng: fix.lng });
      setAccuracy(fix.accuracy);
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <Button variant="line" block disabled={busy} onClick={ask}>
        <LocateFixed aria-hidden className="size-4.5" />
        {t(busy ? "Finding you…" : value ? "Location added. Update it" : "Use my current location")}
      </Button>
      <p role="status" className="mt-1 text-sm text-ink-2">
        {problem ? t(problem) : accuracy != null ? t("Found you, to within about {d}. Check the dot on the map.", { d: about(accuracy) }) : t(value ? "Saved with your details." : "Needed to show how near you are.")}
      </p>
      {value && (
        <div className="relative z-0 mt-2 h-44 overflow-hidden rounded-control border-2 border-ink">
          <LiveMap center={[value.lat, value.lng]} pins={[]} label={t("Your place")} />
        </div>
      )}
    </div>
  );
}
