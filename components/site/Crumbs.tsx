import Link from "next/link";

/** The way back: an arrow to the level above, then the trail to this page. */
export function Crumbs({ trail, here }: { trail: [string, string][]; here: string }) {
  const [up] = trail.slice(-1);
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-4">
      <Link href={up[0]} aria-label={`Back to ${up[1]}`} className="group grid size-11 shrink-0 place-items-center border border-edge transition-colors hover:border-accent hover:text-accent">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.6" className="transition-transform duration-300 ease-glide group-hover:-translate-x-0.5" aria-hidden><path d="M6 1 1 6l5 5M1 6h17" /></svg>
      </Link>
      <ol className="flex min-w-0 items-center text-[0.975rem]">
        {trail.map(([href, label]) => <li key={href} className="flex shrink-0 items-center"><Link href={href} className="py-2 text-muted transition-colors hover:text-fg">{label}</Link><span aria-hidden className="mx-3 h-3.5 w-px rotate-[24deg] bg-edge" /></li>)}
        <li aria-current="page" className="truncate font-medium">{here}</li>
      </ol>
    </nav>
  );
}
