import { query } from "./db.ts";

export type ServiceInput = {
  name: string; summary: string; description: string; includes: string[]; duration: string; price_from: number | null;
  image: string | null; before_image: string | null; after_image: string | null; position: number; published: boolean; at_home: boolean;
};
export type Service = ServiceInput & { id: number; slug: string };

const order = "ORDER BY position, id";
export const listServices = () => query<Service>(`SELECT * FROM services WHERE published ${order}`);
export const allServices = () => query<Service>(`SELECT * FROM services ${order}`);
export const serviceBySlug = async (slug: string): Promise<Service | undefined> =>
  (await query<Service>("SELECT * FROM services WHERE slug=$1 AND published", [slug]))[0];
export const serviceById = async (id: number): Promise<Service | undefined> => (await query<Service>("SELECT * FROM services WHERE id=$1", [id]))[0];

const columns = ["name", "summary", "description", "includes", "duration", "price_from", "image", "before_image", "after_image", "position", "published", "at_home"] as const;

export async function createService(s: ServiceInput): Promise<number> {
  const slug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "service";
  const [{ id }] = await query<{ id: number }>(
    `INSERT INTO services (slug, ${columns.join(",")})
     VALUES (CASE WHEN EXISTS (SELECT 1 FROM services WHERE slug=$1) THEN $1 || '-' || substr(md5(random()::text),1,4) ELSE $1 END, ${columns.map((_, i) => `$${i + 2}`).join(",")}) RETURNING id`,
    [slug, ...columns.map((c) => s[c])],
  );
  return id;
}
export const updateService = (id: number, s: ServiceInput) =>
  query(`UPDATE services SET ${columns.map((c, i) => `${c}=$${i + 2}`).join(",")} WHERE id=$1`, [id, ...columns.map((c) => s[c])]);
/** Past bookings keep the service's name. */
export const deleteService = (id: number) => query("DELETE FROM services WHERE id=$1", [id]);
