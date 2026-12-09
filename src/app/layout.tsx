import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { DeskChrome } from "@/components/desk-chrome";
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
          <DeskChrome
            nav={
              <Suspense fallback={<div className="bg-pine md:min-h-screen" />}>
                <SideNav />
              </Suspense>
            }
            top={
              <Suspense fallback={<div className="h-14 border-b" />}>
                <TopBar />
              </Suspense>
            }
          >
            {children}
          </DeskChrome>
        </TitleProvider>
      </body>
    </html>
  );
}
