import { cx } from "./ui";

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-4xl leading-none font-extrabold tracking-[-0.043em]">{title}</h1>
      {children}
    </div>
  );
}

export function Table({ head, rows, numeric = [], caption }: {
  head: string[];
  rows: React.ReactNode[][];
  numeric?: number[];
  caption: string;
}) {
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
