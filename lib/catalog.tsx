"use client";

// Workers and reviews: from the database when there is one, sample data otherwise.
import { createContext, useContext, useEffect, useState } from "react";
import { reviews as sampleReviews, workers as sampleWorkers, type Worker } from "./data";

export type Review = { workerId: string; by: string; stars: number; text: string; when: string };

const sample = {
  workers: sampleWorkers,
  reviews: sampleReviews.map((r): Review => ({ ...r, workerId: "ramesh" })),
};

const Ctx = createContext<{ workers: Worker[]; reviews: Review[] }>(sample);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [catalog, setCatalog] = useState(sample);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STATIC_SITE) return;
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => d.workers?.length && setCatalog({ workers: d.workers, reviews: d.reviews }))
      .catch(() => {}); // keep sample data when offline
  }, []);
  return <Ctx.Provider value={catalog}>{children}</Ctx.Provider>;
}

export const useCatalog = () => useContext(Ctx);
