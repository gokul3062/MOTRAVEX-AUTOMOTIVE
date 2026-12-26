import type { Metadata, Viewport } from "next";
import { business, siteUrl } from "@/lib/business";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${business.name} | ${business.tagline}`, template: "%s | MOTRAVEX AUTOMOTIVE" },
  description: "Pre-owned luxury cars, servicing, repairs, detailing and restoration. Browse the collection, book the workshop or sell your car.",
  openGraph: { siteName: business.name, type: "website", locale: "en_IN", images: ["/photos/hero.jpg"] },
};
export const viewport: Viewport = { themeColor: "#121314", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
