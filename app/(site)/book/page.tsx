import type { Metadata } from "next";
import { Photo } from "@/components/Photo";
import { PageHead } from "@/components/site/PageHead";
import { business } from "@/lib/business";
import { openDays } from "@/lib/dates";
import { bookingByRef } from "@/lib/bookings";
import { listServices } from "@/lib/services";
import { mayOpen } from "@/lib/account";
import { BookingForm } from "./BookingForm";

export const metadata: Metadata = { title: "Book a service", description: "Book servicing, repairs, detailing or restoration. Choose a day and time, and we'll confirm.", alternates: { canonical: "/book" } };

export default async function Book({ searchParams }: PageProps<"/book">) {
  const { service, again, at, ...given } = await searchParams;
  const text = (k: string) => (typeof given[k] === "string" ? given[k].slice(0, 60) : "");
  const services = await listServices();
  // "Book again" fills in the car, but only for a booking this visitor may already see.
  const last = typeof again === "string" && (await mayOpen(again)) ? await bookingByRef(again) : undefined;
  return (
    <>
      <PageHead title="Book a service" photo="/photos/general-servicing.jpg" focus="object-[50%_65%]" back={["/services", "All services"]}>In our workshop, or where your car is parked. We&rsquo;ll confirm the time with you first.</PageHead>
      <div className="on-dark bg-obsidian py-10 lg:py-16"><div className="wrap grid gap-16 lg:grid-cols-[1.5fr_1fr] lg:gap-24"><div className="min-w-0">
        <BookingForm
          services={services.map(({ id, name, summary, at_home }) => ({ id, name, summary, at_home }))} chosen={services.find((s) => s.slug === (service ?? last?.service_slug))?.id}
          home={last ? last.place === "home" : at === "home"} pincode={text("pincode")}
          car={text("make") ? { make: text("make"), model: text("model"), registration: text("registration") } : last && { make: last.make, model: last.model, year: last.year ?? undefined, registration: last.registration, km: last.km ?? undefined }}
          days={openDays()} slots={business.slots}
        />
      </div><div className="hidden lg:block"><div className="cut sticky top-28 aspect-[4/5] overflow-hidden [--cut:2.5rem]"><div className="absolute inset-0"><Photo file="/photos/mechanical-repairs.jpg" alt="" sizes="35vw" /></div></div></div></div></div>
    </>
  );
}
