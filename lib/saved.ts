/** Lists of cars kept in cookies on this device, so no account is needed and the server can read them too. */
export const SAVED = "mx_saved", COMPARE = "mx_compare", RECENT = "mx_recent";
export const LIMIT = { [SAVED]: 50, [COMPARE]: 3, [RECENT]: 8 };
export type ListName = keyof typeof LIMIT;

/** `price` is the price when the car was added, so a later drop can be pointed out. */
export type Kept = { id: number; price: number | null };

/** Stored as "15-16900000.12", newest first. */
export const parseList = (value = ""): Kept[] =>
  value.split(".").map((s) => s.split("-").map(Number)).filter(([id]) => Number.isInteger(id) && id > 0 && id < 2 ** 31).slice(0, 50).map(([id, price]) => ({ id, price: price > 0 ? price : null }));
export const formatList = (list: Kept[]) => list.map((k) => (k.price ? `${k.id}-${k.price}` : k.id)).join(".");

/** How much a car has come down since it was saved, or 0. */
export const drop = (was: number | null | undefined, now: number | null) => (was && now !== null && now < was ? was - now : 0);

export const inOrder = <T extends { id: number }>(cars: T[], list: Kept[]) =>
  list.map((k) => cars.find((c) => c.id === k.id)).filter((c): c is T => !!c);
