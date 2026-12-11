"use client";

import { useState } from "react";
import { AdminTitle, Table } from "@/components/admin";
import { Button, Card, Tag, cx, inputClass } from "@/components/ui";

const users = [
  { name: "Priya Nair", role: "Client", joined: "2 Nov 2026", strikes: 0, status: "Active" },
  { name: "Ramesh Kumar", role: "Worker", joined: "14 Oct 2026", strikes: 0, status: "Active" },
  { name: "Salma Begum", role: "Worker", joined: "9 Oct 2026", strikes: 0, status: "Active" },
  { name: "Irfan Pasha", role: "Worker", joined: "21 Nov 2026", strikes: 2, status: "Active" },
  { name: "Arjun Menon", role: "Client", joined: "30 Nov 2026", strikes: 0, status: "Deactivated" },
  { name: "Ganesh Rao", role: "Worker", joined: "3 Nov 2026", strikes: 3, status: "Suspended" },
];

export default function Users() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("All");
  const [status, setStatus] = useState<Record<string, string>>({});
  const list = users.filter((u) => (role === "All" || u.role === role) && u.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <AdminTitle title="Users" />
      <div className="flex flex-wrap gap-2">
        <input aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className={cx(inputClass, "h-11 max-w-xs")} />
        {["All", "Client", "Worker"].map((r) => (
          <Button key={r} variant={role === r ? "ink" : "line"} aria-pressed={role === r} onClick={() => setRole(r)}>{r === "All" ? "All roles" : `${r}s`}</Button>
        ))}
      </div>
      {list.length ? (
        <Table
          caption="Users"
          head={["Name", "Role", "Joined", "Strikes", "Status", "Action"]}
          numeric={[3]}
          rows={list.map((u) => {
            const s = status[u.name] ?? u.status;
            return [
              <b key="n">{u.name}</b>,
              u.role,
              u.joined,
              u.strikes,
              <Tag key="s" tone={s === "Active" ? "good" : s === "Suspended" ? "bad" : "neutral"}>{s}</Tag>,
              <Button key="a" size="sm" variant={s === "Suspended" ? "line" : "danger"} onClick={() => setStatus({ ...status, [u.name]: s === "Suspended" ? "Active" : "Suspended" })}>
                {s === "Suspended" ? "Reactivate" : "Suspend"}
              </Button>,
            ];
          })}
        />
      ) : (
        <Card><p className="font-bold">No user matches “{q}”.</p><p className="text-ink-2">Check the spelling or switch to all roles.</p></Card>
      )}
    </>
  );
}
