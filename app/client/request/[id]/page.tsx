"use client";

import { useState } from "react";
import { notFound, useParams } from "next/navigation";
import { Camera, CircleCheck } from "lucide-react";
import { Page } from "@/components/shell";
import { Avatar, Button, ButtonLink, Card, Field, cx, inputClass } from "@/components/ui";
import { useCatalog } from "@/lib/catalog";
import { categories } from "@/lib/data";

export default function RequestJob() {
  const { workers } = useCatalog();
  const w = workers.find((x) => x.id === useParams().id);
  const [desc, setDesc] = useState("");
  const [photos, setPhotos] = useState(0);
  const [when, setWhen] = useState("Today");
  const [extra, setExtra] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  if (!w) notFound();

  const similar = workers.filter((x) => x.id !== w.id && x.categories.some((c) => w.categories.includes(c)));
  const total = 1 + extra.length;
  const problems = categories.filter((c) => w.categories.includes(c.id)).flatMap((c) => c.problems).slice(0, 6);

  if (sent)
    return (
      <Page title="Request sent" back={`/client/worker/${w.id}`}>
        <Card className="text-center">
          <CircleCheck aria-hidden className="mx-auto size-14 text-good" />
          <p className="mt-2 text-xl font-bold">Sent to {total === 1 ? w.name : `${total} workers`}</p>
          <p className="text-ink-2">{total === 1 ? "You will be notified when they reply." : "The first one to reply opens a chat with you."}</p>
          <ButtonLink href="/client/chat" size="lg" block className="mt-4">Open the chat</ButtonLink>
        </Card>
      </Page>
    );

  return (
    <Page title="Describe the job" back={`/client/worker/${w.id}`}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div>
          <p className="mb-1.5 text-sm font-bold">Tap your problem, or write it below</p>
          <div className="flex flex-wrap gap-2">
            {problems.map((p) => (
              <button key={p} type="button" aria-pressed={desc === p} onClick={() => setDesc(p)} className={cx("min-h-10 rounded-full border-2 border-ink px-4 text-sm font-bold", desc === p ? "bg-brand" : "bg-white")}>
                {p}
              </button>
            ))}
          </div>
        </div>

        <Field label="What needs doing?" hint="A line or two helps the worker quote the right price.">
          <textarea required rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Example: kitchen tap is leaking from the base" className={cx(inputClass, "h-auto py-3")} />
        </Field>

        <div>
          <span className="mb-1.5 block text-sm font-semibold">Photos (up to 4)</span>
          <label className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink bg-white font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink">
            <Camera aria-hidden className="size-5" />
            {photos ? `${photos} photo${photos > 1 ? "s" : ""} added` : "Add photos"}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setPhotos(Math.min(4, e.target.files?.length ?? 0))} />
          </label>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">When?</legend>
          <div className="grid grid-cols-3 gap-2">
            {["Today", "Tomorrow", "Pick a date"].map((d) => (
              <label key={d} className={cx("grid h-12 cursor-pointer place-items-center rounded-full border-2 border-ink font-bold has-focus-visible:ring-2 has-focus-visible:ring-ink", when === d ? "bg-brand" : "bg-white")}>
                <input type="radio" name="when" className="sr-only" checked={when === d} onChange={() => setWhen(d)} />
                {d}
              </label>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {when === "Pick a date" && <input type="date" required aria-label="Date" className={inputClass} />}
            <input type="time" required aria-label="Preferred time" defaultValue="16:00" className={inputClass} />
          </div>
        </fieldset>

        <Field label="Address">
          <input className={inputClass} defaultValue="Flat 204, 12th Main, Indiranagar" required />
        </Field>

        {similar.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Also ask others (up to 4 more)</legend>
            <div className="space-y-2">
              {similar.slice(0, 4).map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-control border-2 border-ink bg-white p-3">
                  <Avatar name={s.name} size={36} />
                  <span className="flex-1"><b>{s.name}</b><span className="block text-sm text-ink-2">{s.km} km · {s.rating} rating</span></span>
                  <input type="checkbox" className="size-5" checked={extra.includes(s.id)} onChange={(e) => setExtra(e.target.checked ? [...extra, s.id] : extra.filter((x) => x !== s.id))} />
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Button type="submit" size="lg" block disabled={!desc.trim()}>Send to {total === 1 ? w.name.split(" ")[0] : `${total} workers`}</Button>
      </form>
    </Page>
  );
}
