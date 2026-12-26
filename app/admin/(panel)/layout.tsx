import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/admin/Nav";
import { Wordmark } from "@/components/site/Logo";
import { counts } from "@/lib/dashboard";
import { requireStaff } from "@/lib/staff";
import { logOut } from "../actions";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | MOTRAVEX admin" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  const n = await counts();
  return (
    <div className="on-dark min-h-svh bg-obsidian lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-line px-3 py-4 max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-r lg:py-7">
        <div className="mb-3 flex items-center justify-between px-4 lg:mb-9"><Link href="/admin" aria-label="MOTRAVEX admin"><Wordmark className="h-4 w-auto" /></Link><Link href="/" className="text-[0.9375rem] text-muted hover:text-fg lg:hidden">View site</Link></div>
        <form action="/admin/search" role="search" className="mb-4 px-1 lg:mb-6"><input type="search" name="q" aria-label="Search the admin" placeholder="Name, phone, plate, ref" className="input !min-h-11 !py-1.5" /></form>
        <Nav links={[["/admin", "Dashboard", 0], ["/admin/analytics", "Analytics", 0], ["/admin/schedule", "Schedule", 0], ["/admin/enquiries", "Enquiries", n.carEnquiries + n.selling], ["/admin/bookings", "Bookings", n.pending], ["/admin/inbox", "Inbox", n.unread], ["/admin/vehicles", "Cars", 0], ["/admin/services", "Services", 0], ["/admin/customers", "Customers", 0], ...(me.role === "owner" ? [["/admin/staff", "Staff", 0] as [string, string, number]] : [])]} />
        <div className="mt-auto flex items-center justify-between gap-3 px-4 pt-3 text-[0.9375rem] lg:block lg:pt-6"><p>{me.name}</p><Link href="/" className="mt-1 hidden text-muted hover:text-fg lg:block">View site</Link><form action={logOut}><button className="text-muted hover:text-fg lg:mt-1">Sign out</button></form></div>
      </aside>
      <main className="min-w-0 px-5 py-8 lg:px-12 lg:py-12"><div className="max-w-[84rem]">{children}</div></main>
    </div>
  );
}
