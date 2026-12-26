import type { Metadata } from "next";
import { Badge, Panel, Title } from "@/components/admin/ui";
import { ActionForm, Input, Select, Submit } from "@/components/form";
import { listStaff, requireOwner } from "@/lib/staff";
import { changeStaff, newStaff } from "../../actions";

export const metadata: Metadata = { title: "Staff" };
export default async function StaffPage() {
  const me = await requireOwner();
  return (
    <><Title>Staff</Title>
      <div className="grid gap-12 xl:grid-cols-[1.5fr_1fr]">
        <ul className="border-t border-rule">{(await listStaff()).map((s) => (
          <li key={s.id} className="border-b border-line py-5"><div className="flex items-center justify-between gap-4"><p><strong className="font-semibold">{s.name}</strong>{s.id === me.id && " (you)"}<span className="block text-muted">{s.username}, {s.role === "owner" ? "owner" : "staff"}</span></p><Badge status={s.active ? "available" : "closed"}>{s.active ? "Active" : "Closed"}</Badge></div>
            <div className="mt-4 flex flex-wrap items-end gap-3"><ActionForm action={changeStaff.bind(null, s.id)} resetOnSave className="flex flex-wrap items-end gap-3"><Input name="password" label="New password" type="password" autoComplete="new-password" minLength={12} /><Submit className="line small" pendingText="Saving…">Set password</Submit></ActionForm>
              {s.id !== me.id && <ActionForm action={changeStaff.bind(null, s.id)}><Submit className="line small" pendingText="Saving…" confirm={s.active ? `Close ${s.name}'s account? They'll be signed out now.` : undefined}>{s.active ? "Close account" : "Open account"}</Submit></ActionForm>}</div></li>))}</ul>
        <Panel title="Add someone"><ActionForm action={newStaff} resetOnSave><Input name="name" label="Name" autoComplete="off" /><Input name="username" label="Username" autoComplete="off" autoCapitalize="none" /><Input name="password" label="Password" type="password" autoComplete="new-password" hint="12 or more characters. Give each person their own." /><Select name="role" label="Role" options={[{ value: "staff", label: "Staff" }, { value: "owner", label: "Owner, can manage accounts" }]} /><Submit className="small justify-self-start" pendingText="Adding…">Add account</Submit></ActionForm></Panel>
      </div></>
  );
}
