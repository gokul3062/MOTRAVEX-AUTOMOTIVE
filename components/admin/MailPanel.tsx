import Link from "next/link";
import { mailReady } from "@/lib/mail";
import { messagesWith } from "@/lib/messages";
import { Composer } from "./Composer";
import { Panel } from "./ui";

/** Email about one request, on its page. */
export async function MailPanel({ to, name, subject, about }: { to: string; name: string; subject: string; about: string }) {
  if (!to) return null;
  const n = (await messagesWith(to)).length;
  return (
    <Panel title="Email">
      {n > 0 && <p className="mb-5"><Link href={`/admin/inbox/${encodeURIComponent(to.toLowerCase())}`} className="link">Open the conversation ({n})</Link></p>}
      <Composer to={to} name={name} subject={about ? `${subject} [${about}]` : subject} about={about} ready={mailReady()} />
    </Panel>
  );
}
