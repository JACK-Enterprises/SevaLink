import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CatalogProvider } from "@/lib/catalog";
import { DemoProvider } from "@/lib/store";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "SevaLink: trusted home help nearby", template: "%s · SevaLink" },
  description: "Find verified electricians, plumbers, maids and carpenters near you. Agree a price, pay safely, release with a code.",
};

export const viewport: Viewport = { themeColor: "#d2e823", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <CatalogProvider>
          <DemoProvider>{children}</DemoProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
