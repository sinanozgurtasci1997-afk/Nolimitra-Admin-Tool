import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { SideNav } from "@/components/nav";
import { TitleProvider } from "@/components/page-title";
import { TopBar } from "@/components/topbar";

const plex = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600"],
  variable: "--font-plex",
});

export const instant = false;

export const metadata: Metadata = {
  title: { default: "Atölye", template: "%s · Atölye" },
  description: "Firmalar, markalar, sözleşmeler, görevler ve aylık tahsilat masası.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${plex.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <a
          href="#icerik"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
        >
          İçeriğe geç
        </a>
        <TitleProvider>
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
        </TitleProvider>
      </body>
    </html>
  );
}
