"use client";

// The app in English, Telugu, Tamil and Hindi. The English sentence is the key, so a sentence
// with no translation shows in English instead of breaking. Admin screens stay in English.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { words } from "./words";

export const LANGS = [
  { id: "en", name: "English", locale: "en-IN" },
  { id: "te", name: "తెలుగు", locale: "te-IN" },
  { id: "ta", name: "தமிழ்", locale: "ta-IN" },
  { id: "hi", name: "हिन्दी", locale: "hi-IN" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];
export type T = (text: string, vars?: Record<string, string | number>) => string;

const column = { te: 0, ta: 1, hi: 2 } as const;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Sentences made on the server arrive already filled in, so they are matched by their shape.
const shapes = Object.keys(words)
  // A shape needs enough fixed words, or "{a} to {b}" would swallow any sentence with "to" in it.
  .filter((k) => k.includes("{") && k.replace(/\{\w+\}/g, "").length >= 8)
  // The most exact shape is tried first.
  .sort((a, b) => b.replace(/\{\w+\}/g, "").length - a.replace(/\{\w+\}/g, "").length)
  .map((key) => {
    const names: string[] = [];
    const pattern = key.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? (names.push(part), "(.+?)") : escape(part))).join("");
    return { key, names, test: new RegExp(`^${pattern}$`) };
  });

const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? String(vars[k]) : all)) : s;

export function translate(lang: Lang, text: string, vars?: Record<string, string | number>): string {
  if (lang === "en") return fill(text, vars);
  const i = column[lang];
  const exact = words[text]?.[i];
  if (exact) return fill(exact, vars);
  if (!vars) {
    // Booking messages end with the booking number, such as "(LS-AB12)".
    const numbered = /^(.+?) (\([A-Z]+-[A-Z0-9]+\))$/.exec(text);
    if (numbered) return `${translate(lang, numbered[1])} ${numbered[2]}`;
    const word = (w: string) => words[w]?.[i] ?? w;
    for (const shape of shapes) {
      const found = shape.test.exec(text);
      if (!found) continue;
      // Captured words such as a service name are translated too.
      return fill(words[shape.key][i], Object.fromEntries(shape.names.map((n, j) => [n, words[found[j + 1]]?.[i] ?? found[j + 1].split(", ").map(word).join(", ")])));
    }
  }
  return fill(text, vars);
}

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });
const STORE = "ls_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, set] = useState<Lang>("en");
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORE);
    } catch {
      // Private browsing can refuse storage. English is used.
    }
    if (LANGS.some((l) => l.id === saved)) set(saved as Lang);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    set(l);
    try {
      localStorage.setItem(STORE, l);
    } catch {
      // The choice still works until the page is closed.
    }
  }, []);
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, locale: LANGS.find((l) => l.id === lang)!.locale };
}

export function useT(): T {
  const { lang } = useContext(Ctx);
  return useCallback((text, vars) => translate(lang, text, vars), [lang]);
}

/** English, Telugu, Tamil, Hindi as one pill, each written in its own script. */
export function LanguagePicker({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className={`inline-flex max-w-full flex-wrap justify-center gap-0.5 rounded-full border-2 border-ink bg-white p-0.5 text-ink ${className}`}>
      {LANGS.map((l) => (
        <button key={l.id} type="button" lang={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}
          className={`min-h-9 rounded-full px-3 text-sm font-bold ${lang === l.id ? "bg-navy text-white" : "hover:bg-brand-tint"}`}>
          {l.name}
        </button>
      ))}
    </div>
  );
}
