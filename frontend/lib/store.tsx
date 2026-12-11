"use client";

// One job shared by the client and worker screens.
// With a database, the backend holds it and enforces every rule (see backend/src/job.ts).
// Without one, it is sample data kept in this browser.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { ChatItem, JobSnapshot, Side, Stage } from "@shared/job-types";

export type { ChatItem, Side, Stage };

/** Completion code used only when there is no database. */
export const DEMO_OTP = "482913";

const initial: JobSnapshot = {
  stage: "negotiating",
  price: null,
  online: true,
  otpTries: 0,
  otp: DEMO_OTP,
  chat: [
    { kind: "text", from: "client", text: "Bedroom fan is not spinning and one switchboard is sparking.", at: "10:02" },
    { kind: "text", from: "worker", text: "I can come today. Fan capacitor and a new switchboard, parts included.", at: "10:04" },
    { kind: "offer", from: "worker", amount: 900, status: "countered", at: "10:05" },
    { kind: "offer", from: "client", amount: 700, status: "countered", at: "10:07" },
    { kind: "offer", from: "worker", amount: 800, status: "open", at: "10:09" },
  ],
};

const KEY = "sevalink-demo-v2";
const now = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

type Api = JobSnapshot & {
  live: boolean;
  /** false until we know where the job is kept, so taps are not lost. */
  ready: boolean;
  problem: string;
  setStage: (s: Stage) => void;
  say: (from: Side, text: string) => void;
  offer: (from: Side, amount: number) => void;
  answer: (accept: boolean) => void;
  setOnline: (v: boolean) => void;
  tryOtp: (code: string) => Promise<boolean>;
  review: (stars: number, comment: string) => void;
  reset: () => void;
};

const Ctx = createContext<Api | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const side: Side = usePathname().startsWith("/worker") ? "worker" : "client";
  const [job, setJob] = useState<JobSnapshot>(initial);
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState("");
  const sent = useRef(0); // ignores a slow poll that started before an action

  // Layout effect: restore the saved sample job before the screen paints.
  useLayoutEffect(() => {
    if (live) return;
    const load = () => {
      const raw = localStorage.getItem(KEY);
      setJob(raw ? (JSON.parse(raw) as JobSnapshot) : initial);
    };
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, [live]);

  // With a database: load, then check every 3 seconds for the other person's moves.
  useEffect(() => {
    // The public demo is plain files: there is no server to ask.
    if (process.env.NEXT_PUBLIC_STATIC_SITE) {
      setReady(true);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let first = true;
    const poll = async () => {
      if (first || !document.hidden) {
        first = false;
        const before = sent.current;
        try {
          const res = await fetch(`/api/job?as=${side}`, { cache: "no-store" });
          const data = await res.json();
          if (stopped) return;
          if (data.source === "sample") return setReady(true);
          if (data.job && before === sent.current) {
            setJob(data.job);
            setLive(true);
            setProblem("");
          } else if (data.error) {
            // A database is set up but not answering: do not pretend taps are saved.
            setLive(true);
            setProblem(data.error);
          }
          setReady(true);
        } catch {
          setLive(true);
          setReady(true);
          setProblem("No connection to the server. Trying again.");
        }
      }
      if (!stopped) timer = setTimeout(poll, 3000);
    };
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [side]);

  const send = useCallback(async (as: Side, action: object): Promise<boolean> => {
    sent.current += 1;
    try {
      const res = await fetch("/api/job", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ as, action }) });
      const data = await res.json();
      if (!res.ok) {
        setProblem(data.error);
        return false;
      }
      setProblem("");
      setJob(data.job);
      return data.ok;
    } catch {
      setProblem("No connection. Please try again.");
      return false;
    }
  }, []);

  const local = useCallback((fn: (d: JobSnapshot) => JobSnapshot) => {
    setJob((d) => {
      const next = fn(d);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const closeOpen = (chat: ChatItem[], status: "countered" | "accepted" | "rejected") =>
    chat.map((m) => (m.kind === "offer" && m.status === "open" ? { ...m, status } : m));

  const api: Api = {
    ...job,
    live,
    ready,
    problem,
    setStage: (to) => (live ? void send(side, { type: "advance", to }) : local((d) => ({ ...d, stage: to }))),
    say: (from, text) =>
      live ? void send(from, { type: "say", text }) : local((d) => ({ ...d, chat: [...d.chat, { kind: "text", from, text, at: now() }] })),
    offer: (from, amount) =>
      live
        ? void send(from, { type: "offer", amount })
        : local((d) => ({ ...d, chat: [...closeOpen(d.chat, "countered"), { kind: "offer", from, amount, status: "open", at: now() }] })),
    answer: (accept) =>
      live
        ? void send(side, { type: "answer", accept })
        : local((d) => {
            const open = d.chat.find((m) => m.kind === "offer" && m.status === "open");
            if (!open || open.kind !== "offer") return d;
            return {
              ...d,
              chat: closeOpen(d.chat, accept ? "accepted" : "rejected"),
              stage: accept ? "locked" : d.stage,
              price: accept ? open.amount : d.price,
            };
          }),
    setOnline: (value) => (live ? void send("worker", { type: "online", value }) : local((d) => ({ ...d, online: value }))),
    tryOtp: async (code) => {
      if (live) return send("worker", { type: "otp", code });
      const ok = code === DEMO_OTP;
      local((d) => (ok ? { ...d, stage: "completed" } : { ...d, otpTries: d.otpTries + 1 }));
      return ok;
    },
    review: (stars, comment) => {
      if (live) void send("client", { type: "review", stars, comment });
    },
    reset: () => (live ? void send(side, { type: "reset" }) : local(() => initial)),
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDemo outside DemoProvider");
  return v;
}
