import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="bg-obsidian text-ivory"><div className="wrap flex min-h-[70svh] flex-col items-start justify-center py-24">
        <h1 className="display text-[clamp(2rem,4vw,3.5rem)]">That page isn&rsquo;t here</h1><p className="mt-4 max-w-lg text-lg text-stone">If you were looking at a car, it may have been sold.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/cars" className="button">Explore cars</Link><Link href="/" className="button line">Home</Link></div>
      </div></main>
      <Footer />
    </>
  );
}
