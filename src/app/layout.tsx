import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { SiteNavigation } from "@/components/site-shell";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const space = localFont({ src: "./fonts/space-grotesk.woff2", weight: "300 700", variable: "--font-space", display: "swap" });

export const metadata: Metadata = {
  title: "Savora — Good food. Better discoveries.",
  description: "Find restaurants for your cravings, revisit favourites, and save places for another day.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={space.variable}>
      <body>
        <SiteNavigation />
        <div id="main-content" tabIndex={-1}>{children}</div>
      </body>
    </html>
  );
}
