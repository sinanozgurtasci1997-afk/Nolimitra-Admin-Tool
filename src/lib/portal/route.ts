import { notFound } from "next/navigation";
import { brandBySlug, type Brand } from "@/lib/portal/sample";

export type BrandParams = Promise<{ marka: string }>;

export async function loadBrand(params: BrandParams): Promise<Brand> {
  const { marka } = await params;
  const brand = brandBySlug(marka);
  if (!brand) notFound();
  return brand;
}
