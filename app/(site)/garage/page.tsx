import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { OwnCars } from "@/components/site/OwnCars";
import { PageHead } from "@/components/site/PageHead";
import { RequestList } from "@/components/site/RequestList";
import { VehicleCard } from "@/components/site/VehicleCard";
import { currentCustomer } from "@/lib/account";
import { allMyRequests } from "@/lib/my-requests";
import { inOrder, parseList, RECENT, SAVED } from "@/lib/saved";
import { vehiclesById } from "@/lib/vehicles";

export const metadata: Metadata = { title: "My garage", robots: { index: false } };

const grid = "grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3";
const title = "display mb-8 text-[clamp(1.625rem,2.8vw,2.375rem)]";

export default async function Garage() {
  const [jar, me] = await Promise.all([cookies(), currentCustomer()]);
  const [saved, seen] = [parseList(jar.get(SAVED)?.value), parseList(jar.get(RECENT)?.value)];
  const ids = [...new Set([...saved, ...seen].map((k) => k.id))];
  const [cars, requests] = await Promise.all([ids.length ? vehiclesById(ids) : [], allMyRequests(me?.id)]);
  const mine = inOrder(cars, saved);
  const recent = inOrder(cars, seen.filter((k) => !saved.some((s) => s.id === k.id))).slice(0, 3);
  const gone = saved.length - mine.length;
  return (
    <>
      <PageHead title="My garage" photo="/photos/ownership.jpg" back={["/", "Home"]}>Your car, the ones you&rsquo;re tempted by, and anything you&rsquo;ve booked with us. Saved cars stay on this device, so there&rsquo;s nothing to sign up for.</PageHead>
      <div className="on-dark bg-obsidian py-12 lg:py-16"><div className="wrap grid gap-20 lg:gap-24">
        <section><h2 className={title}>The car you drive</h2><OwnCars /></section>
        <section>
          <h2 className={title}>Saved</h2>
          {gone > 0 && <p className="mb-8 border-l-2 border-champagne pl-4">{gone === 1 ? "One car you saved is" : `${gone} cars you saved are`} no longer for sale.</p>}
          {mine.length > 0
            ? <div className={grid}>{mine.map((v) => <VehicleCard key={v.id} v={v} was={saved.find((k) => k.id === v.id)?.price} />)}</div>
            : <div><p className="text-lg">Nothing saved yet. Press Save on any car. If its price comes down, you&rsquo;ll see it here.</p><Link href="/cars" className="button mt-6">Explore cars</Link></div>}
        </section>
        {recent.length > 0 && <section><h2 className={title}>Recently viewed</h2><div className={grid}>{recent.map((v) => <VehicleCard key={v.id} v={v} />)}</div></section>}
        <section className="grid gap-x-24 gap-y-8 lg:grid-cols-[1.3fr_1fr]">
          <div><h2 className={title}>Your requests</h2>
            {requests.length > 0 ? <RequestList requests={requests} /> : <p className="text-lg">Bookings and enquiries you send from here will show their progress.</p>}
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">{me ? <Link href="/account" className="link">Your account</Link> : <Link href="/account?next=/garage" className="link">Sign in to see them on any device</Link>}<Link href="/track" className="link">Find one with its reference</Link></div></div>
          <div className="cut self-start bg-graphite p-7 [--cut:1.75rem] lg:p-9"><h2 className="heading text-2xl">Looking for something else?</h2><p className="mt-3 text-muted">Tell us the car you want. If one comes in that fits, we&rsquo;ll contact you.</p><Link href="/find" className="button line mt-6">Ask us to find it</Link></div>
        </section>
      </div></div>
    </>
  );
}
