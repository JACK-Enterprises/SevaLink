"use client";

// Talks to the backend. The public demo on GitHub Pages has no server, so it shows sample data.
import { useCallback, useEffect, useState } from "react";
import { demoGet } from "./demo";

export const isDemoSite = Boolean(process.env.NEXT_PUBLIC_STATIC_SITE);

export async function api<T = { ok: boolean }>(path: string, body?: object): Promise<T> {
  if (isDemoSite) {
    if (body) throw new Error("This public demo has no server, so nothing can be saved. Run the app to try it.");
    return demoGet(path) as T;
  }
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, body
      ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }
      : { cache: "no-store" });
  } catch {
    throw new Error("No connection. Please try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new Error(data?.error ?? "No connection to the server. Please try again.");
  return data as T;
}

/** Loads a path, and with `every` checks it again while the screen is visible. null waits. */
export function useLoad<T>(path: string | null, every = 0) {
  const [state, setState] = useState<{ path: string | null; data?: T; error: string }>({ path: null, error: "" });
  const [turn, setTurn] = useState(0);
  const reload = useCallback(() => setTurn((n) => n + 1), []);

  useEffect(() => {
    if (!path) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const load = async (first: boolean) => {
      if (first || !document.hidden) {
        try {
          const data = await api<T>(path);
          if (!stopped) setState({ path, data, error: "" });
        } catch (err) {
          // Keep what is already on screen, and say what went wrong.
          if (!stopped) setState((s) => ({ path, data: s.path === path ? s.data : undefined, error: (err as Error).message }));
        }
      }
      if (!stopped && every) timer = setTimeout(() => load(false), every);
    };
    load(true);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [path, every, turn]);

  const current = state.path === path;
  return { data: current ? state.data : undefined, error: current ? state.error : "", reload, setData: (data: T) => setState({ path, data, error: "" }) };
}

/** Runs one change at a time, keeping the server's message when it says no. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, run };
}
