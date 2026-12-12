"use client";

import { useState } from "react";
import { AdminTitle, Table, Waiting, useAdmin } from "@/components/admin";
import { Tag } from "@/components/ui";

type Row = { id: number; kind: string; detail: string; suspicious: boolean; who: string | null; when: string };

export default function Activity() {
  const { data, error } = useAdmin<Row[]>("activity");
  const [only, setOnly] = useState(false);
  return (
    <>
      <AdminTitle title="Activity">
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" className="size-5" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Suspicious only</label>
      </AdminTitle>
      {!data ? <Waiting error={error} /> : (
        <Table caption="Recent activity" head={["When", "Who", "What", "Details"]}
          rows={data.filter((a) => !only || a.suspicious).map((a) => [
            a.when, a.who ?? "Not logged in",
            a.suspicious ? <Tag key="k" tone="bad">{a.kind}</Tag> : a.kind,
            a.detail,
          ])} />
      )}
    </>
  );
}
