import { workers } from "@/lib/data";

// Lets the static public demo build one page per sample worker.
export const generateStaticParams = () => workers.map((w) => ({ id: w.id }));

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
