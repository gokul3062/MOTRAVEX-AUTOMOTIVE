import { createHash, randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { isLocal } from "./media-url.ts";
import type { MediaKind } from "./options.ts";
import { deleteVehicle, removeMedia, vehicleMedia } from "./vehicles.ts";

/*
 * Files go from the browser straight to Cloudinary, because Vercel limits what can pass through the server to 4.5 MB.
 * The server signs each upload first and checks Cloudinary's receipt after. The API secret never leaves the server.
 */
type Resource = "image" | "video" | "raw";
const resourceFor = (kind: MediaKind): Resource => (kind === "video" ? "video" : kind === "model" ? "raw" : "image");

function config() {
  const cloud_name = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) throw new Error("Photo storage is not set up. Fill in the Cloudinary values in .env.local.");
  cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  return { cloud_name, api_key, api_secret };
}

export type SignedUpload = { url: string; fields: Record<string, string> };
export type Receipt = { public_id: string; version: number; signature: string };

/** The address and form fields for one upload. Add the file as `file` and POST. Valid for an hour. */
export function signUpload(folder: string, kind: MediaKind = "exterior"): SignedUpload {
  const { cloud_name, api_key, api_secret } = config();
  const resource = resourceFor(kind);
  const limits: Record<Resource, Record<string, string>> = {
    // Shrinks camera originals before they are stored, to stay inside the free plan.
    image: { allowed_formats: "jpg,png,webp,avif,heic", transformation: "c_limit,h_2400,w_2400/q_auto:good" },
    video: { allowed_formats: "mp4,mov,webm" },
    raw: {},
  };
  const signed: Record<string, string> = {
    public_id: `motravex/${folder}/${randomUUID()}${resource === "raw" ? ".glb" : ""}`,
    timestamp: String(Math.floor(Date.now() / 1000)), overwrite: "false", ...limits[resource],
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloud_name}/${resource}/upload`,
    fields: { ...signed, api_key, signature: cloudinary.utils.api_sign_request(signed, api_secret) },
  };
}

/** True only if Cloudinary signed this receipt and the file is in the folder it was meant for. */
export function receiptIsGenuine(folder: string, r: Receipt) {
  const { api_secret } = config();
  const expected = createHash("sha1").update(`public_id=${r.public_id}&version=${r.version}${api_secret}`).digest("hex");
  return typeof r.public_id === "string" && r.public_id.startsWith(`motravex/${folder}/`) && r.signature === expected;
}

export async function destroyFile(file: string, kind: MediaKind = "exterior") {
  if (isLocal(file)) return;
  config();
  const { result } = await cloudinary.uploader.destroy(file, { invalidate: true, resource_type: resourceFor(kind) });
  if (result !== "ok" && result !== "not found") throw new Error(`Cloudinary could not delete ${file}: ${result}`);
}

export async function deleteMedia(vehicleId: number, ids: number[]) {
  const gone = await removeMedia(vehicleId, ids);
  await Promise.all(gone.map((m) => destroyFile(m.file, m.kind)));
}
export async function deleteVehicleAndFiles(id: number) {
  const media = await vehicleMedia(id);
  await deleteVehicle(id);
  await Promise.all(media.map((m) => destroyFile(m.file, m.kind)));
}
