import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/business";
import { listServices } from "@/lib/services";
import { listVehicles } from "@/lib/vehicles";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cars, services] = await Promise.all([listVehicles(), listServices()]);
  return [
    ...["", "/cars", "/services", "/book", "/home-service", "/sell", "/find", "/about", "/contact", "/faq", "/privacy", "/terms"].map((p) => ({ url: siteUrl + p })),
    ...services.map((s) => ({ url: `${siteUrl}/services/${s.slug}` })),
    ...cars.filter((c) => !c.demo).map((c) => ({ url: `${siteUrl}/cars/${c.slug}`, lastModified: c.updated_at })),
  ];
}
