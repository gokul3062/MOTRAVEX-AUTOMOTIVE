/** Builds image and video addresses. Safe in the browser: no secrets. */
const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const base = `https://res.cloudinary.com/${cloud}`;

/** Files that ship with the site start with a slash; everything staff upload is a Cloudinary ID. */
export const isLocal = (file: string) => file.startsWith("/");

/** Cloudinary resizes, compresses and picks AVIF, WebP or JPEG for the visitor's browser. */
export const photoUrl = (file: string, width: number) =>
  isLocal(file) ? file : `${base}/image/upload/c_limit,w_${width}/f_auto/q_auto/${file}`;

/** Few sizes on purpose: each is made once, and each counts against the free plan. */
const WIDTHS = [480, 960, 1600];
export const photoSrcSet = (file: string) => WIDTHS.map((w) => `${photoUrl(file, w)} ${w}w`).join(", ");

export const videoUrl = (file: string) => `${base}/video/upload/q_auto,c_limit,w_1600/${file}.mp4`;
export const videoPoster = (file: string) => `${base}/video/upload/so_0,c_limit,w_1600/q_auto/${file}.jpg`;
export const modelUrl = (file: string) => (isLocal(file) ? file : `${base}/raw/upload/${file}`);
