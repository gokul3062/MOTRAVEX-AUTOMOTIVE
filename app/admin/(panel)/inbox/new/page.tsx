import type { Metadata } from "next";
import { Composer } from "@/components/admin/Composer";
import { Title } from "@/components/admin/ui";
import { mailReady } from "@/lib/mail";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Write an email" };
export default async function NewMail() {
  await requireStaff();
  return <><Title back={["/admin/inbox", "Inbox"]}>Write an email</Title><div className="max-w-3xl"><Composer ready={mailReady()} /></div></>;
}
