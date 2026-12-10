"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Rail = { collapsed: boolean; toggle: () => void };

const RailContext = createContext<Rail>({ collapsed: false, toggle: () => {} });

export function useRail() {
  return useContext(RailContext);
}

const KEY = "atolye:menu-dar";

// Müşteri portalı kendi düzenini taşır; ajans masasının yan menüsü ve üst çubuğu orada gösterilmez.
// Yan menü daraltılabilir: daralınca yalnızca ikonlar kalır, tercih tarayıcıda saklanır.
export function DeskChrome({ nav, top, children }: { nav: ReactNode; top: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    // Tercih yalnızca tarayıcıda okunabilir; ilk boyamadan sonra uygulanır.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.localStorage.getItem(KEY) === "1") setCollapsed(true);
  }, []);

  if (path === "/portal" || path.startsWith("/portal/")) return <>{children}</>;

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    window.localStorage.setItem(KEY, next ? "1" : "0");
  };

  return (
    <RailContext.Provider value={{ collapsed, toggle }}>
      <div className={cn("md:grid md:min-h-screen md:transition-[grid-template-columns] md:duration-200", collapsed ? "md:grid-cols-[72px_1fr]" : "md:grid-cols-[232px_1fr]")}>
        {nav}
        <div className="min-w-0">
          {top}
          <main id="icerik" className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
            {children}
          </main>
        </div>
      </div>
    </RailContext.Provider>
  );
}
