"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { useT } from "@/lib/i18n";

/** Shrinks a picked photo on the phone, so uploads are small and quick. Returns JPEG as base64. */
export async function shrink(file: File, max = 1000) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Use a JPG or PNG photo.");
  });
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

/** A file as it is, in base64, for certificates. */
export const asBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(file);
  });

export const photoUrl = (id: string) => `/api/files/${id}`;

export function Photos({ photos, onRemove }: { photos: { id: string; caption?: string }[]; onRemove?: (id: string) => void }) {
  const t = useT();
  return (
    <ul className="grid grid-cols-3 gap-2">
      {photos.map((p, i) => (
        <li key={p.id} className="relative">
          {onRemove && (
            <button type="button" aria-label={t("Remove photo {n}", { n: i + 1 })} onClick={() => onRemove(p.id)}
              className="absolute top-1 right-1 z-10 grid size-9 place-items-center rounded-full border-2 border-ink bg-white text-bad">
              <X aria-hidden className="size-4" />
            </button>
          )}
          <a href={photoUrl(p.id)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-control border-2 border-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p.id)} alt={p.caption || t("Photo {n}", { n: i + 1 })} loading="lazy" className="aspect-square w-full object-cover" />
          </a>
          {p.caption && <p className="mt-1 truncate text-sm font-semibold">{p.caption}</p>}
        </li>
      ))}
    </ul>
  );
}

export function PhotoButton({ label, onPick, multiple, accept = "image/*" }: { label: string; onPick: (files: File[]) => Promise<unknown> | void; multiple?: boolean; accept?: string }) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-control border-2 border-dashed border-ink bg-white px-4 py-2 text-center font-bold hover:bg-brand-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <ImagePlus aria-hidden className="size-5 shrink-0" />
      {busy ? t("Adding…") : label}
      <input
        type="file" accept={accept} multiple={multiple} disabled={busy} className="sr-only"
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
