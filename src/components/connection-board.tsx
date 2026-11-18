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
  { id: "ga4", name: "GA4", hint: "Mülk" },
  { id: "meta", name: "Meta", hint: "Reklam hesabı" },
  { id: "gsc", name: "Search Console", hint: "Site" },
  { id: "google_ads", name: "Google Ads", hint: "Hesap" },
  { id: "shopify", name: "Shopify", hint: "Mağaza" },
] as const;

const SITE = [
  { id: "wordpress", name: "WordPress" },
  { id: "hosting", name: "Hosting" },
  { id: "domain", name: "Alan adı" },
] as const;

export function ConnectionBoard({
  companies,
  brands,
  links,
}: {
  companies: { id: string; name: string }[];
  brands: { id: string; companyId: string; name: string }[];
  links: ConnectionLink[];
}) {
  const [companyId, setCompanyId] = useState("");
  const shown = companies.filter((company) => !companyId || company.id === companyId);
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

  return (
    <div className="grid gap-6">
      <label className="grid max-w-xs gap-1 text-sm">
        <span className="font-medium">Firma</span>
        <select value={companyId} onChange={(event) => setCompanyId(event.target.value)} className="h-9 rounded-lg border bg-card px-2">
          <option value="">Tümü</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
      </label>
      {shown.map((company) => {
        const companyBrands = brands.filter((brand) => brand.companyId === company.id);
        const loose = byBrand.get(`${company.id}:`) ?? [];
        return (
          <section key={company.id} className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-heading text-2xl">{company.name}</h2>
              <Link href={`/firmalar/${company.id}`} className="text-sm underline">
                Firma kaydı
              </Link>
            </div>
            {companyBrands.length === 0 ? <p className="text-sm text-muted-foreground">Marka yok.</p> : null}
            {companyBrands.map((brand) => (
              <BrandLinks key={brand.id} name={brand.name} links={byBrand.get(`${company.id}:${brand.id}`) ?? []} />
            ))}
            {loose.length > 0 ? <BrandLinks name="Markasız" links={loose} /> : null}
          </section>
        );
      })}
    </div>
  );
}

function BrandLinks({ name, links }: { name: string; links: ConnectionLink[] }) {
  const site = links.filter((link) => SITE.some((item) => item.id === link.kind));
  return (
    <div className="grid gap-2 rounded-2xl border bg-card p-4">
      <h3 className="font-medium">{name}</h3>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {CHANNELS.map((channel) => {
          const record = links.find((link) => link.kind === channel.id);
          return (
            <div key={channel.id} className="rounded-xl bg-muted/60 px-3 py-2">
              <p className="text-xs text-muted-foreground">{channel.name}</p>
              {record ? (
                <>
                  <p className="mt-1 text-sm font-medium">{record.label}</p>
                  <p className="truncate text-xs text-muted-foreground">{record.externalRef || channel.hint}</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">Yok</p>
              )}
            </div>
          );
        })}
      </div>
      {site.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Site: {site.map((item) => item.label).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}
