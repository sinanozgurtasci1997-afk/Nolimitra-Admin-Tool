"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// Müşteri portalı kendi düzenini taşır; ajans masasının yan menüsü ve üst çubuğu orada gösterilmez.
export function DeskChrome({ nav, top, children }: { nav: ReactNode; top: ReactNode; children: ReactNode }) {
  const path = usePathname();
  if (path === "/portal" || path.startsWith("/portal/")) return <>{children}</>;
  return (
    <div className="md:grid md:min-h-screen md:grid-cols-[232px_1fr]">
      {nav}
      <div className="min-w-0">
        {top}
        <main id="icerik" className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
