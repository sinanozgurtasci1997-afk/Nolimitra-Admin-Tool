"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const TitleContext = createContext<(title: string) => void>(() => {});

const PAGES: Record<string, string> = {
  "/": "Özet",
  "/projeler": "Projeler",
  "/takvim": "Takvim",
  "/plan": "Plan",
  "/firmalar": "Firmalar",
  "/sozlesmeler": "Sözleşmeler",
  "/aylik": "Aylık defter",
  "/ekip": "Ekip",
  "/baglantilar": "Bağlantılar",
  "/portfoy": "Portföy",
  "/reklam": "Reklam merkezi",
  "/onaylar": "Onay kuyruğu",
  "/gecmis": "Değişiklik geçmişi",
  "/uyarilar": "Uyarılar",
  "/yetkiler": "Roller ve yetkiler",
};

export function TitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState("");
  return (
    <TitleContext.Provider value={setTitle}>
      <TitleState.Provider value={title}>{children}</TitleState.Provider>
    </TitleContext.Provider>
  );
}

const TitleState = createContext("");

export function PageTitle({ title }: { title: string }) {
  const setTitle = useContext(TitleContext);
  useEffect(() => {
    setTitle(title);
    return () => setTitle("");
  }, [setTitle, title]);
  return null;
}

export function PageLabel() {
  const path = usePathname();
  const override = useContext(TitleState);
  if (override) return <p className="truncate text-sm font-medium">{override}</p>;
  if (path.startsWith("/projeler/") && path !== "/projeler") return <p className="truncate text-sm font-medium">Proje</p>;
  const exact = PAGES[path];
  if (exact) return <p className="truncate text-sm font-medium">{exact}</p>;
  const section = Object.keys(PAGES).find((item) => item !== "/" && path.startsWith(`${item}/`));
  return <p className="truncate text-sm font-medium">{section ? PAGES[section] : "Atölye"}</p>;
}
