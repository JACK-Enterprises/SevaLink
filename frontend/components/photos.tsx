"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";

/** Shrinks a picked photo on the phone, so uploads are small and quick. Returns JPEG as base64. */
export async function shrink(file: File, max = 1000) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}

export const photoUrl = (id: string) => `/api/files/${id}`;

export function Photos({ photos }: { photos: { id: string; caption?: string }[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {photos.map((p, i) => (
        <li key={p.id}>
          <a href={photoUrl(p.id)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-control border-2 border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p.id)} alt={p.caption || `Photo ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
          </a>
          {p.caption && <p className="mt-1 truncate text-sm font-semibold">{p.caption}</p>}
        </li>
      ))}
    </ul>
  );
}

export function PhotoButton({ label, onPick, multiple }: { label: string; onPick: (files: File[]) => Promise<unknown> | void; multiple?: boolean }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border-2 border-dashed border-ink bg-white px-4 text-center font-bold hover:bg-brand-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <ImagePlus aria-hidden className="size-5" />
      {busy ? "Adding photo…" : label}
      <input
        type="file" accept="image/*" multiple={multiple} disabled={busy} className="sr-only"
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          try {
            await onPick(files);
          } finally {
            setBusy(false);
          }
        }}
      />
    </label>
  );
}
