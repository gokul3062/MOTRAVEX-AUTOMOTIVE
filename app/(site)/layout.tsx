import { Footer } from "@/components/site/Footer";
import { CompareTray } from "@/components/site/CompareTray";
import { CountView } from "@/components/site/CountView";
import { Header } from "@/components/site/Header";
import { PageTransition } from "@/components/site/PageTransition";
import { TabBar } from "@/components/site/TabBar";
import { WelcomeBack } from "@/components/site/WelcomeBack";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="fixed left-4 top-4 z-50 -translate-y-24 bg-ivory px-4 py-3 font-semibold focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main"><PageTransition>{children}</PageTransition></main>
      <Footer />
      <TabBar />
      <CompareTray />
      <WelcomeBack />
      <CountView />
    </>
  );
}
