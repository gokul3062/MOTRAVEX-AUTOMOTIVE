import Link from "next/link";
import type { myRequests } from "@/lib/my-requests";

export function RequestList({ requests }: { requests: Awaited<ReturnType<typeof myRequests>> }) {
  return (
    <ul className="border-t border-rule">{requests.map((r) => (
      <li key={r.ref} className="border-b border-line"><Link href={`/track/${r.ref}`} className="group flex flex-wrap items-baseline justify-between gap-x-8 py-4"><span><strong className="font-semibold transition-colors group-hover:text-accent">{r.title}</strong><span className="block text-muted">{r.about}</span></span><span className="text-right"><span className="font-medium">{r.status}</span><span className="figures block text-muted">{r.ref}</span></span></Link></li>))}
    </ul>
  );
}
