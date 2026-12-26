import { query, transaction } from "./db.ts";
import type { Media, MediaKind, VehicleStatus } from "./options.ts";

export type VehicleInput = {
  make: string; model: string; variant: string; year: number; km: number; price: number | null;
  body: string; fuel: string; transmission: string; colour: string; interior: string;
  engine: string; power_bhp: number | null; torque_nm: number | null; drivetrain: string; seats: number | null;
  owners: number | null; registered: string; state: string; insurance_until: string | null; emission: string;
  overview: string; condition: string; inspection: string; warranty: string;
  status: VehicleStatus; published: boolean; featured: boolean; demo: boolean;
};
export type Vehicle = VehicleInput & { id: number; slug: string; cover: string | null; has_spin: boolean; updated_at: Date };

export const vehicleName = (v: { make: string; model: string }) => `${v.make} ${v.model}`;

const select = `SELECT v.*,
  (SELECT file FROM vehicle_media WHERE vehicle_id=v.id AND kind='exterior' ORDER BY position, id LIMIT 1) AS cover,
  EXISTS (SELECT 1 FROM vehicle_media WHERE vehicle_id=v.id AND kind IN ('spin','model')) AS has_spin
  FROM vehicles v`;
/** What the public may see. Sold cars leave the site. */
const listed = "v.published AND v.status <> 'sold'";

export type VehicleFilter = Partial<Record<
  "make" | "model" | "body" | "fuel" | "transmission" | "state" | "owners" | "minPrice" | "maxPrice" | "minYear" | "maxYear" | "maxKm" | "sort", string>>;

const order: Record<string, string> = {
  newest: "v.id DESC", low: "v.price ASC NULLS LAST, v.id", high: "v.price DESC NULLS LAST, v.id", km: "v.km, v.id", year: "v.year DESC, v.id DESC",
};
const ranges = { minPrice: "v.price >=", maxPrice: "v.price <=", minYear: "v.year >=", maxYear: "v.year <=", maxKm: "v.km <=" } as const;

export function listVehicles(f: VehicleFilter = {}): Promise<Vehicle[]> {
  const where = [listed];
  const args: (string | number | string[])[] = [];
  for (const key of ["make", "model"] as const) if (f[key]) where.push(`v.${key} = $${args.push(f[key])}`);
  // These may hold several choices: body=SUV,Sedan. "3" owners means three or more.
  for (const key of ["body", "fuel", "transmission", "state", "owners"] as const)
    if (f[key]) where.push(`${key === "owners" ? "(CASE WHEN v.owners > 3 THEN 3 ELSE v.owners END)::text" : `v.${key}`} = ANY($${args.push(f[key].split(",").slice(0, 40))}::text[])`);
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const n = Number(f[key]);
    if (f[key] && Number.isInteger(n) && n >= 0 && n < 2 ** 31) where.push(`${ranges[key]} $${args.push(n)}`);
  }
  const by = (f.sort && Object.hasOwn(order, f.sort) && order[f.sort]) || order.newest;
  return query(`${select} WHERE ${where.join(" AND ")} ORDER BY ${by}`, args);
}

export const featuredVehicles = (limit: number) =>
  query<Vehicle>(`${select} WHERE ${listed} AND v.status='available' ORDER BY v.featured DESC, v.id DESC LIMIT $1`, [limit]);
export const relatedVehicles = (v: Vehicle) =>
  query<Vehicle>(`${select} WHERE ${listed} AND v.id <> $1 ORDER BY (v.body=$2)::int + (v.make=$3)::int DESC, abs(coalesce(v.price,0) - $4), v.id DESC LIMIT 3`,
    [v.id, v.body, v.make, v.price ?? 0]);
export const vehiclesById = (ids: number[]) => query<Vehicle>(`${select} WHERE ${listed} AND v.id = ANY($1::int[])`, [ids]);
export const vehicleBySlug = async (slug: string): Promise<Vehicle | undefined> =>
  (await query<Vehicle>(`${select} WHERE ${listed} AND v.slug=$1`, [slug]))[0];

/** Makes and models on sale, with counts, for filters and the home page. */
export const stock = () =>
  query<{ make: string; model: string; body: string; fuel: string; transmission: string; state: string; owners: string | null; n: number }>(
    `SELECT make, model, body, fuel, transmission, state, (CASE WHEN owners > 3 THEN 3 ELSE owners END)::text AS owners, count(*)::int AS n FROM vehicles v WHERE ${listed} GROUP BY 1,2,3,4,5,6,7 ORDER BY 1,2`);

/** Where a car sits in the collection, newest first, with the cars either side. */
export async function vehicleNeighbours(id: number) {
  const all = await query<{ id: number; slug: string; make: string; model: string }>(`SELECT id, slug, make, model FROM vehicles v WHERE ${listed} ORDER BY ${order.newest}`);
  const i = all.findIndex((v) => v.id === id);
  if (i < 0 || all.length < 2) return null;
  const near = (n: number) => { const v = all[(n + all.length) % all.length]; return { slug: v.slug, name: vehicleName(v) }; };
  return { at: i + 1, total: all.length, previous: near(i - 1), next: near(i + 1) };
}

/** The ends of the price, year and mileage scales. */
export const stockRange = async () =>
  (await query<{ price: number; from: number; to: number; km: number }>(
    `SELECT coalesce(max(price),0) AS price, coalesce(min(year),2000) AS from, coalesce(max(year),2000) AS to, coalesce(max(km),0) AS km FROM vehicles v WHERE ${listed}`))[0];

export const vehicleMedia = (id: number) =>
  query<Media>("SELECT id, kind, file FROM vehicle_media WHERE vehicle_id=$1 ORDER BY kind, position, id", [id]);

export type HistoryEntry = { id: number; done_on: string; km: number | null; work: string; amount: number | null };
export const vehicleHistory = (id: number) =>
  query<HistoryEntry>("SELECT id, done_on, km, work, amount FROM vehicle_service_history WHERE vehicle_id=$1 ORDER BY done_on DESC, id DESC", [id]);

/* Staff only below. */

export const allVehicles = () => query<Vehicle>(`${select} ORDER BY (v.status='sold'), v.id DESC`);
export const vehicleById = async (id: number): Promise<Vehicle | undefined> => (await query<Vehicle>(`${select} WHERE v.id=$1`, [id]))[0];

const columns = [
  "make", "model", "variant", "year", "km", "price", "body", "fuel", "transmission", "colour", "interior",
  "engine", "power_bhp", "torque_nm", "drivetrain", "seats", "owners", "registered", "state", "insurance_until", "emission",
  "overview", "condition", "inspection", "warranty", "status", "published", "featured", "demo",
] as const satisfies readonly (keyof VehicleInput)[];

export function createVehicle(v: VehicleInput): Promise<number> {
  return transaction(async (q) => {
    const [{ id }] = await q<{ id: number }>(
      `INSERT INTO vehicles (slug, ${columns.join(",")}) VALUES ($1,${columns.map((_, i) => `$${i + 2}`).join(",")}) RETURNING id`,
      [crypto.randomUUID(), ...columns.map((c) => v[c])],
    );
    const words = `${v.year} ${v.make} ${v.model} ${v.variant}`.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
    await q("UPDATE vehicles SET slug=$1 WHERE id=$2", [`${words}-${id}`, id]);
    return id;
  });
}

/** The day a car became sold is noted once, and forgotten if it comes back on sale. */
const noteSale = (id: number) => query("UPDATE vehicles SET sold_on = CASE WHEN status='sold' THEN coalesce(sold_on, (now() AT TIME ZONE 'Asia/Kolkata')::date) END WHERE id=$1", [id]);

/** The slug is kept, so links already shared keep working. */
export const updateVehicle = async (id: number, v: VehicleInput) => {
  await query(`UPDATE vehicles SET updated_at=now(), ${columns.map((c, i) => `${c}=$${i + 2}`).join(",")} WHERE id=$1`, [id, ...columns.map((c) => v[c])]);
  await noteSale(id);
};
export const setVehicle = async (id: number, field: "status" | "published" | "featured", value: string | boolean) => {
  await query(`UPDATE vehicles SET ${field}=$2, updated_at=now() WHERE id=$1`, [id, value]);
  if (field === "status") await noteSale(id);
};

/* These change the records only. To remove the files too, use lib/uploads.ts. */
export const deleteVehicle = (id: number) => query("DELETE FROM vehicles WHERE id=$1", [id]);
export const addMedia = (vehicleId: number, kind: MediaKind, file: string, position?: number) =>
  query(`INSERT INTO vehicle_media (vehicle_id, kind, file, position)
         VALUES ($1,$2,$3, coalesce($4::int, (SELECT coalesce(max(position),0)+1 FROM vehicle_media WHERE vehicle_id=$1 AND kind=$2)))`,
    [vehicleId, kind, file, position ?? null]);
export const removeMedia = (vehicleId: number, ids: number[]) =>
  query<Media>("DELETE FROM vehicle_media WHERE vehicle_id=$1 AND id = ANY($2::int[]) RETURNING id, kind, file", [vehicleId, ids]);
/** Makes a photo first of its kind. The first exterior photo is the cover. */
export const putFirst = (vehicleId: number, id: number) =>
  query(`UPDATE vehicle_media m SET position = (SELECT min(position)-1 FROM vehicle_media WHERE vehicle_id=$1 AND kind=m.kind) WHERE vehicle_id=$1 AND id=$2`, [vehicleId, id]);
export const addHistory = (vehicleId: number, h: { done_on: string; km: number | null; work: string }) =>
  query("INSERT INTO vehicle_service_history (vehicle_id, done_on, km, work) VALUES ($1,$2,$3,$4)", [vehicleId, h.done_on, h.km, h.work]);
export const removeHistory = (vehicleId: number, id: number) =>
  query("DELETE FROM vehicle_service_history WHERE vehicle_id=$1 AND id=$2", [vehicleId, id]);
