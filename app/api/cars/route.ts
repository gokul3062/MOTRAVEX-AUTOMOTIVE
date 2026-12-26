import { listServices } from "@/lib/services";
import { listVehicles, vehicleName } from "@/lib/vehicles";

export const revalidate = 300;

/** The whole collection in brief, for search and for what has changed since a visitor was last here. */
export async function GET() {
  const [cars, services] = await Promise.all([listVehicles(), listServices()]);
  return Response.json({
    cars: cars.map((v) => ({ id: v.id, slug: v.slug, name: vehicleName(v), variant: v.variant, year: v.year, price: v.price, body: v.body, fuel: v.fuel, cover: v.cover })),
    services: services.map(({ slug, name, summary }) => ({ slug, name, summary })),
  });
}
