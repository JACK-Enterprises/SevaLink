"use client";

// The worker on the way can share where they are, so the customer can watch them arrive.
import { useEffect, useRef, useState } from "react";
import { Navigation } from "lucide-react";
import { useT } from "@/lib/i18n";
import { Button, Card, ErrorNote } from "./ui";

export function ShareLocation({ send }: { send: (action: object) => Promise<boolean> }) {
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState("");
  const t = useT();
  const post = useRef(send);
  post.current = send;

  useEffect(() => {
    if (!on) return;
    let last = 0;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setProblem("");
        if (Date.now() - last < 15000) return;
        last = Date.now();
        post.current({ type: "locate", lat: p.coords.latitude, lng: p.coords.longitude });
      },
      (e) => setProblem(e.code === 1 ? "Location is blocked. Allow it for this site in your browser settings, then try again." : "Waiting for your location…"),
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [on]);

  return (
    <Card>
      <p className="font-bold">{t(on ? "The customer can see you coming." : "Let the customer see you on the way.")}</p>
      <p className="text-sm text-ink-2">{t(on ? "Keep this screen open. It stops when you mark that you have arrived." : "Your location is shown only to this customer, only until you arrive.")}</p>
      {problem && <ErrorNote>{problem}</ErrorNote>}
      <Button variant={on ? "line" : "ink"} block className="mt-3" onClick={() => { setOn(!on); if (on) post.current({ type: "stoplocate" }); }}>
        <Navigation aria-hidden className="size-4" /> {t(on ? "Stop sharing" : "Share my live location")}
      </Button>
    </Card>
  );
}
