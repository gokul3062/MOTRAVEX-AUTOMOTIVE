import Image from "next/image";
import { cn } from "@/lib/cn";
import { isLocal, photoSrcSet, photoUrl } from "@/lib/media-url";

/**
 * Fills its box, which must be positioned and have a size. `sizes` tells the browser how wide the photo
 * will be shown, so it fetches the right one. Set `eager` only for the photo at the top of a page.
 */
export function Photo({ file, alt, sizes, eager, className }: { file: string; alt: string; sizes: string; eager?: boolean; className?: string }) {
  const fill = cn("absolute inset-0 size-full object-cover", className);
  if (isLocal(file)) return <Image src={file} alt={alt} fill sizes={sizes} preload={eager} className={fill} />;
  // Cloudinary already sizes these, so next/image would only use up a second quota.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photoUrl(file, 960)} srcSet={photoSrcSet(file)} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={fill} />;
}
