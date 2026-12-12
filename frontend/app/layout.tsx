import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "LabourSathi: Find Work. Find Workers.", template: "%s · LabourSathi" },
  description: "Find verified electricians, plumbers, carpenters and more near you. Agree a price, pay safely, release with a code.",
};

export const viewport: Viewport = { themeColor: "#d2e823", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
