"use client";

import { api, useAction, useLoad } from "@/lib/api";
import { Button, ErrorNote, Loading, cx } from "./ui";

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-4xl leading-none font-extrabold tracking-[-0.043em]">{title}</h1>
      {children}
    </div>
  );
}

/** A report as a spreadsheet file. Cells that a spreadsheet would run as a formula are made plain text. */
export function CsvButton({ name, head, rows }: { name: string; head: string[]; rows: (string | number)[][] }) {
  const cell = (v: string | number) => {
    const text = String(v ?? "");
    const safe = typeof v === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const save = () => {
    // The first character tells Excel the file is UTF-8, so names in Indian scripts stay readable.
    const file = new Blob(["\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `laboursathi-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return <Button size="sm" variant="line" disabled={!rows.length} onClick={save}>Download report (CSV)</Button>;
}

export function Table({ head, rows, numeric = [], caption, empty = "Nothing here yet." }: {
  head: string[];
  rows: React.ReactNode[][];
  numeric?: number[];
  caption: string;
  empty?: string;
}) {
  if (!rows.length) return <p className="rounded-card border-2 border-ink bg-white p-5 font-semibold">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-card border-2 border-ink bg-white">
      <table className="w-full min-w-[34rem] text-left text-[0.95rem]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-ink bg-brand-tint">
            {head.map((h, i) => (
              <th key={h} scope="col" className={cx("px-4 py-3 text-sm font-bold", numeric.includes(i) && "text-right")}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-0 hover:bg-ground">
              {r.map((c, j) => (
                <td key={j} className={cx("px-4 py-3 align-middle", numeric.includes(j) && "tabular text-right")}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One admin list, plus a way to change it that reloads it. */
export function useAdmin<T>(view: string) {
  const load = useLoad<T>(`admin?view=${view}`, 15000);
  const action = useAction();
  const change = (body: object) =>
    action.run(async () => {
      await api("admin", body);
      load.reload();
    });
  return { data: load.data, error: action.error || load.error, busy: action.busy, change };
}

export function Waiting({ error }: { error: string }) {
  return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
}

export function Small({ children, onClick, variant = "line", disabled }: { children: React.ReactNode; onClick: () => void; variant?: "brand" | "line" | "danger"; disabled?: boolean }) {
  return <Button size="sm" variant={variant} disabled={disabled} onClick={onClick}>{children}</Button>;
}
