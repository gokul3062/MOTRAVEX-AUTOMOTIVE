import Link from "next/link";
import type { ReactNode } from "react";
import { ActionForm, Select, Submit, Textarea } from "@/components/form";
import { saveNote } from "@/app/admin/actions";
import { cn } from "@/lib/cn";
import type { Note } from "@/lib/enquiries";
import { stamp } from "@/lib/format";
import { NOTE_KINDS, noteKindLabel } from "@/lib/options";

export function Title({ children, back, action }: { children: ReactNode; back?: [string, string]; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div>{back && <Link href={back[0]} className="text-muted underline-offset-4 hover:underline">{back[1]}</Link>}<h1 className="display text-[clamp(1.75rem,3vw,2.5rem)]">{children}</h1></div>{action}
    </div>
  );
}
export function Panel({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={cn("border-t border-rule pt-5", className)}>{title && <h2 className="heading mb-5 text-xl">{title}</h2>}{children}</section>;
}
const tones: Record<string, string> = { new: "bg-accent text-obsidian", pending: "bg-accent text-obsidian", available: "border-accent text-accent", confirmed: "border-accent text-accent", viewing_confirmed: "border-accent text-accent", in_progress: "border-accent text-accent", reserved: "border-danger text-danger" };
export const Badge = ({ status, children }: { status: string; children: ReactNode }) => <span className={cn("inline-block whitespace-nowrap border border-transparent px-2 py-0.5 text-[0.9375rem] font-medium", tones[status] ?? "border-edge text-muted")}>{children}</span>;

/** Filters as links, so the browser's back button works. */
export function Tabs({ base, name, now, items, keep = {} }: { base: string; name: string; now: string; items: [string, string][]; keep?: Record<string, string> }) {
  return (
    <nav className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1" aria-label={`Filter by ${name}`}>
      {items.map(([value, label]) => {
        const q = new URLSearchParams(Object.entries({ ...keep, [name]: value }).filter(([, v]) => v)).toString();
        return <Link key={value} href={q ? `${base}?${q}` : base} aria-current={value === now ? "true" : undefined} className="shrink-0 border border-edge px-3.5 py-2 text-[0.975rem] font-medium text-muted transition-colors hover:text-fg aria-[current]:border-accent aria-[current]:text-fg">{label}</Link>;
      })}
    </nav>
  );
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="border-t border-line py-10 text-lg text-muted">{children}</p>;

/** A list row that is one large link: what it is, a detail line, and its state on the right. */
export function Row({ href, title, detail, side, lead }: { href: string; title: ReactNode; detail: ReactNode; side: ReactNode; lead?: ReactNode }) {
  return (
    <li className="border-b border-line"><Link href={href} className="group flex items-center gap-4 py-4 transition-colors hover:bg-graphite sm:px-3">
      {lead}<span className="min-w-0 grow"><span className="block font-semibold group-hover:text-accent">{title}</span><span className="figures block text-[0.975rem] text-muted">{detail}</span></span><span className="figures shrink-0 text-right">{side}</span>
    </Link></li>
  );
}
export const Facts = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl>{rows.filter(([, v]) => v || v === 0).map(([k, v]) => <div key={k} className="grid gap-x-6 border-b border-line py-2.5 sm:grid-cols-[10rem_1fr]"><dt className="text-muted">{k}</dt><dd className="figures whitespace-pre-line break-words">{v}</dd></div>)}</dl>
);

export function NotesPanel({ id, notes }: { id: string; notes: Note[] }) {
  return (
    <Panel title="Follow-up">
      <ActionForm action={saveNote.bind(null, id)} resetOnSave className="gap-3">
        <div className="grid gap-3 sm:grid-cols-[11rem_1fr]"><Select name="kind" label="Type" options={NOTE_KINDS.map((k) => ({ value: k, label: noteKindLabel[k] }))} /><Textarea name="body" label="What happened, or what's next" rows={2} /></div>
        <Submit className="line small justify-self-start" pendingText="Adding…">Add note</Submit>
      </ActionForm>
      <ol className="mt-6">{notes.map((n) => <li key={n.id} className="border-t border-line py-3"><p className="text-[0.9375rem] text-muted">{noteKindLabel[n.kind]}, {n.author ?? "customer"}, {stamp(n.created_at)}</p><p className="whitespace-pre-line">{n.body}</p></li>)}</ol>
    </Panel>
  );
}
export const AssignField = ({ staff, now }: { staff: { id: number; name: string; active: boolean }[]; now: number | null }) =>
  <Select name="assigned_to" label="Handled by" placeholder="Nobody yet" defaultValue={now ? String(now) : ""} options={staff.filter((s) => s.active || s.id === now).map((s) => ({ value: String(s.id), label: s.name }))} />;
