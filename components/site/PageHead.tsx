import type { ReactNode } from "react";
import { Crumbs } from "./Crumbs";

/** The dark band that opens a page. `back` adds the way back to the level above. */
export function PageHead({ title, here, back, children }: { title: ReactNode; here?: string; back?: [href: string, label: string]; children?: ReactNode }) {
  return (
    <div className="bg-obsidian text-ivory">
      <div className="wrap pb-3 pt-8 lg:pb-5 lg:pt-11">
        {back && <div className="mb-6"><Crumbs trail={[back]} here={here ?? String(title)} /></div>}
        <h1 className="display text-[clamp(2.125rem,4.2vw,4.25rem)]">{title}</h1>
        {children && <div className="mt-4 max-w-[42rem] text-lg text-stone">{children}</div>}
      </div>
    </div>
  );
}
