import Link from "next/link";

type Near = { slug: string; name: string };
const step = "group flex min-h-11 items-center gap-3 border border-edge px-3.5 font-medium transition-colors hover:border-accent hover:text-accent";
const Arrow = ({ back }: { back?: boolean }) => <svg width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="1.7" className={back ? "rotate-180" : ""} aria-hidden><path d="m1.5 1 6 6-6 6" /></svg>;

/** Steps through the collection one car at a time, and round again at the end. */
export function CarPager({ at, total, previous, next }: { at: number; total: number; previous: Near; next: Near }) {
  return (
    <nav aria-label="Browse cars" className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
      <Link href={`/cars/${previous.slug}`} aria-label={`Previous car: ${previous.name}`} className={step}><Arrow back /><span className="max-w-40 truncate max-xl:hidden">{previous.name}</span></Link>
      <p className="figures px-2 text-[0.975rem] text-muted"><span className="text-fg">{at}</span> of {total}</p>
      <Link href={`/cars/${next.slug}`} aria-label={`Next car: ${next.name}`} className={step}><span className="max-w-40 truncate max-xl:hidden">{next.name}</span><Arrow /></Link>
    </nav>
  );
}
