import Link from "next/link";
import type { RequestSummary } from "@/lib/my-requests";

export function RequestList({ requests }: { requests: RequestSummary[] }) {
  return (
    <ul className="border-t border-rule">{requests.map((r) => (
      <li key={r.ref} className="border-b border-line"><Link href={`/track/${r.ref}`} className="group flex flex-wrap items-baseline justify-between gap-x-8 py-4"><span className="min-w-0"><strong className="font-semibold transition-colors group-hover:text-accent">{r.title}</strong><span className="block text-muted">{r.about}</span><span className="figures block text-muted">{r.when}</span></span><span className="mt-1 flex w-full items-baseline justify-between gap-4 sm:mt-0 sm:block sm:w-auto sm:text-right"><span className="font-medium">{r.status}</span><span className="figures block text-muted">{r.ref}</span></span></Link></li>))}
    </ul>
  );
}
