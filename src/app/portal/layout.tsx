import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Müşteri portalı", template: "%s · Nolimitra" },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="portal-theme">{children}</div>;
}
