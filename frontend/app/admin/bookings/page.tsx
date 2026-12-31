"use client";

import { AdminTitle, CsvButton, Table, Waiting, useAdmin } from "@/components/admin";
import { Tag, stageTone } from "@/components/ui";
import { inr } from "@shared/money";
import { stageLabel, type Stage } from "@shared/types";

type Row = { id: string; customer: string; worker: string; service: string; state: Stage; emergency: boolean; price: number | null; when: string };

export default function Bookings() {
  const { data, error } = useAdmin<Row[]>("bookings");
  return (
    <>
      <AdminTitle title="Bookings">
        <CsvButton name="bookings" head={["Booking", "Date", "Customer", "Worker", "Service", "Emergency", "State", "Price"]}
          rows={(data ?? []).map((b) => [b.id, b.when, b.customer, b.worker, b.service, b.emergency ? "yes" : "no", stageLabel[b.state], b.price ?? ""])} />
      </AdminTitle>
      {!data ? <Waiting error={error} /> : (
        <Table caption="All bookings" head={["Booking", "Date", "Customer", "Worker", "Service", "State", "Price"]} numeric={[6]} empty="No bookings yet."
          rows={data.map((b) => [
            <b key="i">{b.id}</b>, b.when, b.customer, b.worker,
            b.emergency ? `${b.service} (emergency)` : b.service,
            <Tag key="s" tone={stageTone(b.state)}>{stageLabel[b.state]}</Tag>,
            b.price ? inr(b.price) : "Not agreed",
          ])} />
      )}
    </>
  );
}
