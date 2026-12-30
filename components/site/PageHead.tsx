import type { ReactNode } from "react";
import { Photo } from "@/components/Photo";
import { cn } from "@/lib/cn";
import { Crumbs } from "./Crumbs";
import { Letters } from "./Words";

/**
 * The dark band that opens a page. `back` adds the way back to the level above. With a `photo`, the photo fills the
 * band behind the words on a phone, and the right side of it, cut on the logo's angle, on a wide window.
 */
export function PageHead({ title, here, back, photo, focus, children }: { title: ReactNode; here?: string; back?: [href: string, label: string]; photo?: string; /** Which part of the photo to keep, as an object-position class. */ focus?: string; children?: ReactNode }) {
  return (
    <div className="page-head relative overflow-clip bg-obsidian text-ivory">
      {photo && (
        <div className="page-photo absolute inset-0 lg:left-[44%]">
          <div className="page-push absolute inset-0"><Photo file={photo} alt="" sizes="(min-width: 64rem) 56vw, 100vw" eager className={focus} /></div>
          <div className="absolute inset-0 bg-linear-to-t from-obsidian via-obsidian/65 to-obsidian/60 lg:bg-linear-to-r lg:from-obsidian/55 lg:via-transparent lg:to-transparent" />
        </div>
      )}
      <div className={cn("wrap relative pb-3 pt-8 lg:pb-5 lg:pt-11", photo && "flex min-h-[min(21rem,72svh)] flex-col pb-8 lg:min-h-[min(25rem,60svh)] lg:pb-14")}>
        {back && <div className={cn("mb-6", photo && "max-lg:[&_*]:text-ivory")}><Crumbs trail={[back]} here={here ?? String(title)} /></div>}
        <div className={cn(photo && "mt-auto lg:max-w-[46%]")}>
          <h1 className="display text-[clamp(2.125rem,4.2vw,4.25rem)]">{typeof title === "string" ? <Letters text={title} now /> : title}</h1>
          {children && <div className="mt-4 max-w-[42rem] text-lg text-stone">{children}</div>}
        </div>
      </div>
    </div>
  );
}
