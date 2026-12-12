"use client";

// Who is signed in, and the service list every screen needs.
import { createContext, useContext } from "react";
import type { Announcement, Category, User, WorkerStatus } from "@shared/types";
import { api, useLoad } from "./api";
import { defaultCategories } from "./demo";

type Me = { user: User | null; unread: number; worker: { status: WorkerStatus; online: boolean } | null };
type Session = {
  /** false until we know who is signed in. */
  ready: boolean;
  me: User | null;
  unread: number;
  worker: Me["worker"];
  categories: Category[];
  announcements: Announcement[];
  problem: string;
  refresh: () => void;
  logout: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const who = useLoad<Me>("me", 15000);
  const catalog = useLoad<{ categories: Category[]; announcements: Announcement[] }>(`catalog?as=${who.data?.user?.role ?? ""}`, 60000);
  const session: Session = {
    ready: Boolean(who.data || who.error),
    me: who.data?.user ?? null,
    unread: who.data?.unread ?? 0,
    worker: who.data?.worker ?? null,
    categories: catalog.data?.categories ?? defaultCategories,
    announcements: catalog.data?.announcements ?? [],
    problem: who.error,
    refresh: () => {
      who.reload();
      catalog.reload();
    },
    logout: async () => {
      await api("auth/logout", {});
      location.assign(process.env.NEXT_PUBLIC_BASE_PATH || "/");
    },
  };
  return <Ctx.Provider value={session}>{children}</Ctx.Provider>;
}

export function useSession() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
}

export const homeFor = (role: User["role"]) => (role === "admin" ? "/admin" : role === "worker" ? "/worker" : "/customer");
