import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Composer } from "@/components/admin/Composer";
import { Title } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { stamp } from "@/lib/format";
import { mailReady } from "@/lib/mail";
import { listThreads, markRead, messagesWith } from "@/lib/messages";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Conversation" };

export default async function Conversation({ params }: PageProps<"/admin/inbox/[thread]">) {
  await requireStaff();
  const thread = decodeURIComponent((await params).thread);
  const [messages, threads] = await Promise.all([messagesWith(thread), listThreads()]);
  if (!messages.length) notFound();
  const who = threads.find((t) => t.thread === thread);
  const last = messages.at(-1)!;
  after(() => markRead(thread));
  return (
    <>
      <Title back={["/admin/inbox", "Inbox"]} action={who?.customer_id && <Link href={`/admin/customers/${who.customer_id}`} className="button line small">Customer record</Link>}>{who?.name ?? thread}</Title>
      <p className="-mt-5 mb-8 text-muted">{thread}</p>
      <ol className="mb-12 grid max-w-3xl gap-3">{messages.map((m) => (
        <li key={m.id} className={cn("p-5", m.direction === "in" ? "mr-6 bg-graphite sm:mr-20" : "ml-6 border border-line sm:ml-20")}>
          <p className="mb-2 flex flex-wrap justify-between gap-x-6 text-[0.9375rem] text-muted"><span className="font-semibold text-fg">{m.direction === "in" ? m.sender_name || m.thread : (m.author ?? "Sent by the website")}</span><span className="figures">{stamp(m.created_at)}</span></p>
          <p className="mb-2 text-[0.9375rem] text-muted">{m.subject}{m.ref && <> · <Link href={`/admin/${m.ref.startsWith("MXB") ? "bookings" : "enquiries"}/${m.ref}`} className="link">{m.ref}</Link></>}</p>
          <p className="whitespace-pre-line break-words">{m.body}</p>
        </li>))}
      </ol>
      <div className="max-w-3xl border-t border-rule pt-6"><h2 className="heading mb-5 text-xl">Reply</h2><Composer key={last.id} to={thread} name={who?.customer_id ? who.name : ""} subject={/^re:/i.test(last.subject) || last.direction === "out" ? last.subject : `Re: ${last.subject}`} about={last.ref ?? ""} ready={mailReady()} /></div>
    </>
  );
}
