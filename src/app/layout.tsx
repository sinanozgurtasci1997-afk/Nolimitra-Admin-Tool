import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { SideNav } from "@/components/nav";
import { TopBar } from "@/components/topbar";

const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
});

export const instant = false;

export const metadata: Metadata = {
  title: { default: "Atölye", template: "%s · Atölye" },
  description: "Firmalar, markalar, sözleşmeler, görevler ve aylık tahsilat masası.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${outfit.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <a
          href="#icerik"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
        >
          İçeriğe geç
        </a>
        <div className="md:grid md:min-h-screen md:grid-cols-[232px_1fr]">
          <Suspense fallback={<div className="bg-pine md:min-h-screen" />}>
            <SideNav />
          </Suspense>
          <div className="min-w-0">
            <Suspense fallback={<div className="h-14 border-b" />}>
              <TopBar />
            </Suspense>
            <main id="icerik" className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
