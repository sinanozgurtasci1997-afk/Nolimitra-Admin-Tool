"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type ConnectionLink = {
  id: string;
  companyId: string;
  brandId: string;
  kind: string;
  label: string;
  url: string;
  externalRef: string;
};

const CHANNELS = [
  { id: "ga4", name: "GA4" },
  { id: "meta", name: "Meta" },
  { id: "gsc", name: "Search Console" },
  { id: "google_ads", name: "Google Ads" },
  { id: "shopify", name: "Shopify" },
] as const;

const SITE = new Set(["wordpress", "hosting", "domain", "diger"]);

export function ConnectionBoard({
  companies,
  brands,
  links,
}: {
  companies: { id: string; name: string }[];
  brands: { id: string; companyId: string; name: string }[];
  links: ConnectionLink[];
}) {
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const company = companies.find((item) => item.id === companyId) ?? companies[0];
  const byBrand = useMemo(() => {
    const map = new Map<string, ConnectionLink[]>();
    for (const link of links) {
      const key = `${link.companyId}:${link.brandId}`;
      const list = map.get(key) ?? [];
      list.push(link);
      map.set(key, list);
    }
    return map;
  }, [links]);

  function connectedCount(id: string) {
    return links.filter((link) => link.companyId === id && CHANNELS.some((channel) => channel.id === link.kind)).length;
  }

  if (!company) return <p className="text-sm text-muted-foreground">Firma yok.</p>;

  const companyBrands = brands.filter((brand) => brand.companyId === company.id);
  const loose = byBrand.get(`${company.id}:`) ?? [];

  return (
    <div className="grid items-start gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
        {companies.map((item) => {
          const on = item.id === company.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => setCompanyId(item.id)}
              className={on ? "shrink-0 rounded-xl bg-foreground px-3 py-2 text-left text-background md:w-full" : "shrink-0 rounded-xl border bg-card px-3 py-2 text-left md:w-full"}
            >
              <span className="block text-sm font-medium">{item.name}</span>
              <span className={on ? "text-xs text-background/70" : "text-xs text-muted-foreground"}>{connectedCount(item.id)} panel</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-2xl">{company.name}</h2>
          <Link href={`/firmalar/${company.id}`} className="text-sm underline">
            Kayıt ekle
          </Link>
        </div>
        {companyBrands.length === 0 ? <p className="text-sm text-muted-foreground">Marka yok.</p> : null}
        {companyBrands.map((brand) => (
          <BrandTable key={brand.id} name={brand.name} links={byBrand.get(`${company.id}:${brand.id}`) ?? []} />
        ))}
        {loose.length > 0 ? <BrandTable name="Markasız" links={loose} /> : null}
      </div>
    </div>
  );
}

function BrandTable({ name, links }: { name: string; links: ConnectionLink[] }) {
  const site = links.filter((link) => SITE.has(link.kind));
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <h3 className="border-b px-4 py-3 font-medium">{name}</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Panel</th>
              <th className="px-4 py-2 font-medium">Durum</th>
              <th className="px-4 py-2 font-medium">Kayıt</th>
              <th className="px-4 py-2 font-medium">Numara</th>
            </tr>
          </thead>
          <tbody>
            {CHANNELS.map((channel) => {
              const record = links.find((link) => link.kind === channel.id);
              return (
                <tr key={channel.id} className="border-t">
                  <td className="px-4 py-2.5 font-medium">{channel.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={record ? "text-foreground" : "text-muted-foreground"}>{record ? "Bağlı" : "Yok"}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    {record?.url ? (
                      <a href={record.url} target="_blank" rel="noreferrer" className="underline">
                        {record.label}
                      </a>
                    ) : (
                      record?.label || "—"
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{record?.externalRef || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {site.length > 0 ? (
        <p className="border-t px-4 py-2 text-sm text-muted-foreground">Site · {site.map((item) => item.label).join(" · ")}</p>
      ) : null}
    </section>
  );
}
