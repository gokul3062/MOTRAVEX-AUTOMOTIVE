"use client";
import { useRouter } from "next/navigation";
import { useCarList } from "@/components/site/useCarList";
import { COMPARE } from "@/lib/saved";

export function Remove({ id, name }: { id: number; name: string }) {
  const { toggle } = useCarList(COMPARE);
  const router = useRouter();
  return <button type="button" className="font-semibold text-muted transition-colors hover:text-accent" aria-label={`Remove ${name}`} onClick={() => { toggle({ id, price: null }); router.refresh(); }}>Remove</button>;
}

export function ClearAll() {
  const { clear } = useCarList(COMPARE);
  const router = useRouter();
  return <button type="button" className="link" onClick={() => { clear(); router.refresh(); }}>Remove all from compare</button>;
}
