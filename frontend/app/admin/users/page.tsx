"use client";

import { useState } from "react";
import { AdminTitle, CsvButton, Small, Table, Waiting, useAdmin } from "@/components/admin";
import { ErrorNote, Tag, cx, inputClass } from "@/components/ui";

type Row = { id: string; role: string; name: string; phone: string; city: string; blocked: boolean; joined: string; status: string | null; bookings: number };

export default function Users() {
  const admin = useAdmin<Row[]>("users");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  if (!admin.data) return <><AdminTitle title="Customers and workers" /><Waiting error={admin.error} /></>;
  const list = admin.data.filter((u) => (!role || u.role === role) && `${u.name} ${u.phone} ${u.city}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <AdminTitle title="Customers and workers">
        <CsvButton name="users" head={["Name", "Mobile", "City", "Type", "Status", "Joined", "Bookings", "Blocked"]}
          rows={list.map((u) => [u.name, u.phone, u.city, u.role, u.status ?? "", u.joined, u.bookings, u.blocked ? "yes" : "no"])} />
      </AdminTitle>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Search" placeholder="Search name, mobile or city" value={q} onChange={(e) => setQ(e.target.value)} className={cx(inputClass, "max-w-sm")} />
        <select aria-label="Kind of account" value={role} onChange={(e) => setRole(e.target.value)} className="h-12 rounded-full border-2 border-ink bg-white px-3 font-bold">
          <option value="">Everyone</option>
          <option value="customer">Customers</option>
          <option value="worker">Workers</option>
        </select>
      </div>
      {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
      <Table caption="Customers and workers" head={["Name", "Mobile", "City", "Type", "Joined", "Bookings", "Account"]} numeric={[5]}
        rows={list.map((u) => [
          <b key="n">{u.name}</b>, u.phone, u.city,
          u.role === "worker" ? `Worker · ${u.status}` : "Customer",
          u.joined, u.bookings,
          <span key="a" className="flex items-center gap-2">
            {u.blocked && <Tag tone="bad">Blocked</Tag>}
            <Small variant={u.blocked ? "line" : "danger"} disabled={admin.busy} onClick={() => admin.change({ type: "block", userId: u.id, blocked: !u.blocked })}>{u.blocked ? "Unblock" : "Block"}</Small>
          </span>,
        ])} />
    </>
  );
}
