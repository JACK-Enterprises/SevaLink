"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { Account } from "@/components/account";
import { Page } from "@/components/shell";
import { WorkArt } from "@/components/work-art";
import { Button, Card, Field, cx, inputClass } from "@/components/ui";
import { categories, portfolio, type CategoryId } from "@/lib/data";
import { useDemo } from "@/lib/store";

export default function WorkerProfile() {
  const { stage } = useDemo();
  const [skills, setSkills] = useState<Partial<Record<CategoryId, { rate: string; years: string }>>>({
    electrician: { rate: "300", years: "9" },
    ac: { rate: "450", years: "5" },
  });
  const [radius, setRadius] = useState(8);
  const [saved, setSaved] = useState(false);
  const count = Object.keys(skills).length;

  const toggle = (id: CategoryId) => {
    setSaved(false);
    setSkills((s) => {
      const next = { ...s };
      if (next[id]) delete next[id];
      else next[id] = { rate: "", years: "" };
      return next;
    });
  };
  const set = (id: CategoryId, key: "rate" | "years", v: string) => {
    setSaved(false);
    setSkills((s) => ({ ...s, [id]: { ...s[id]!, [key]: v.replace(/\D/g, "") } }));
  };

  return (
    <Page title="Your profile" back="/worker">
      <Card>
        <h2 className="text-lg font-bold">Work you do</h2>
        <p className="text-sm text-ink-2">Pick all that apply, then set your visit charge.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={!!skills[c.id]} onClick={() => toggle(c.id)}
              className={cx("flex h-11 items-center gap-2 rounded-full border-2 border-ink px-4 font-bold", skills[c.id] ? "bg-brand" : "bg-white hover:bg-brand-tint")}>
              <c.icon aria-hidden className="size-4" /> {c.name}
            </button>
          ))}
        </div>
        {categories.filter((c) => skills[c.id]).map((c) => (
          <fieldset key={c.id} className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3">
            <legend className="float-left col-span-2 mb-1 font-bold">{c.name}</legend>
            <Field label="Visit charge (₹)"><input className={inputClass} inputMode="numeric" value={skills[c.id]!.rate} onChange={(e) => set(c.id, "rate", e.target.value)} /></Field>
            <Field label="Years of experience"><input className={inputClass} inputMode="numeric" value={skills[c.id]!.years} onChange={(e) => set(c.id, "years", e.target.value)} /></Field>
          </fieldset>
        ))}
      </Card>

      <Card className="space-y-3">
        <Field label={`Service area: ${radius} km`}>
          <input type="range" min={1} max={20} value={radius} onChange={(e) => { setRadius(Number(e.target.value)); setSaved(false); }} className="w-full" />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start"><input type="time" defaultValue="08:00" className={inputClass} /></Field>
          <Field label="End"><input type="time" defaultValue="20:00" className={inputClass} /></Field>
        </div>
      </Card>

      <Button size="lg" block disabled={!count} onClick={() => setSaved(true)}>{count ? "Save changes" : "Pick at least one kind of work"}</Button>
      {saved && <p role="status" className="text-center font-semibold text-good">Saved.</p>}

      <section>
        <h2 className="mb-2 text-xl font-bold">Your past work</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {portfolio.map((p) => (
            <li key={p.title}>
              <WorkArt kind={p.art} label={p.title} />
              <p className="mt-1.5 font-semibold">{p.title}</p>
              <p className="text-sm text-ink-2">{p.date}</p>
            </li>
          ))}
          <li>
            <label className="grid aspect-[8/5] cursor-pointer place-items-center rounded-control border-2 border-dashed border-ink bg-white text-center font-semibold has-focus-visible:ring-2 has-focus-visible:ring-ink">
              <span><ImagePlus aria-hidden className="mx-auto size-6" />Add photo or video</span>
              <input type="file" accept="image/*,video/*" className="sr-only" />
            </label>
          </li>
        </ul>
      </section>

      <Account name="Ramesh Kumar" jobOpen={stage !== "negotiating" && stage !== "completed"} />
    </Page>
  );
}
