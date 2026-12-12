"use client";

import { AdminTitle, Small, Table, Waiting, useAdmin } from "@/components/admin";
import { ErrorNote } from "@/components/ui";

type Row = { id: number; booking: string; by: string; about: string; byRole: string; stars: number; comment: string; hidden: boolean; when: string };

export default function Reviews() {
  const admin = useAdmin<Row[]>("reviews");
  return (
    <>
      <AdminTitle title="Ratings and reviews" />
      {!admin.data ? <Waiting error={admin.error} /> : (
        <>
          {admin.error && <ErrorNote>{admin.error}</ErrorNote>}
          <Table caption="Reviews" head={["Booking", "Date", "From", "About", "Stars", "Comment", "Shown"]} numeric={[4]} empty="No reviews yet."
            rows={admin.data.map((r) => [
              r.booking, r.when, `${r.by} (${r.byRole})`, r.about, r.stars, r.comment || "-",
              <Small key="h" variant={r.hidden ? "line" : "danger"} disabled={admin.busy} onClick={() => admin.change({ type: "review", reviewId: r.id, hidden: !r.hidden })}>{r.hidden ? "Show again" : "Hide"}</Small>,
            ])} />
        </>
      )}
    </>
  );
}
