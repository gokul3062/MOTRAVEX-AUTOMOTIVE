import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Row, Tabs, Title } from "@/components/admin/ui";
import { stamp } from "@/lib/format";
import { mailReady, repliesReady } from "@/lib/mail";
import { listThreads } from "@/lib/messages";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Inbox" };

export default async function Inbox({ searchParams }: PageProps<"/admin/inbox">) {
  await requireStaff();
  const unread = (await searchParams).show === "unread";
  const threads = await listThreads(unread);
  return (
    <>
      <Title action={<Link href="/admin/inbox/new" className="button small">Write an email</Link>}>Inbox</Title>
      {!repliesReady() && <p className="mb-8 max-w-3xl border-l-2 border-accent pl-4">{mailReady() ? "Sending works. Replies go to your own mailbox until receiving is set up." : "Email isn't connected yet. Customers won't get confirmations, and you can write only from your own mail app."} <span className="text-muted">The steps are in docs/email.md and take about 15 minutes, with a domain you own.</span></p>}
      <Tabs base="/admin/inbox" name="show" now={unread ? "unread" : ""} items={[["", "All"], ["unread", "Unread"]]} />
      {threads.length ? <ul className="border-t border-line">{threads.map((t) => <Row key={t.thread} href={`/admin/inbox/${encodeURIComponent(t.thread)}`} title={<>{t.name}{t.unread > 0 && <span className="figures ml-3 bg-accent px-1.5 text-[0.875rem] text-obsidian">{t.unread} new</span>}</>} detail={<><span className="text-fg">{t.subject}</span><span className="line-clamp-1">{t.direction === "out" && "You: "}{t.body}</span></>} side={<span className="text-[0.9375rem] text-muted">{stamp(t.created_at)}</span>} />)}</ul> : <Empty>{unread ? "Nothing unread." : "Emails you send and receive will be listed here."}</Empty>}
    </>
  );
}
