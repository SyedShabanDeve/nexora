import { lazy, Suspense } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import BootSequence from "@/components/BootSequence";
import Atmosphere from "@/components/Atmosphere";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import CommandCenter from "@/components/sections/CommandCenter";
import AgentTownSection from "@/components/sections/AgentTownSection";
import LiveTasks from "@/components/sections/LiveTasks";
import VoiceSection from "@/components/sections/VoiceSection";
import Features from "@/components/sections/Features";
import FreeSection from "@/components/sections/FreeSection";
import Faq from "@/components/sections/Faq";
import FinalCta from "@/components/sections/FinalCta";
import Footer from "@/components/Footer";

// Overlays nobody sees on first paint — keep them out of the initial bundle.
const CommandPalette = lazy(() => import("@/components/CommandPalette"));
const DownloadModal = lazy(() => import("@/components/DownloadModal"));
const LegalModal = lazy(() => import("@/components/LegalModal"));

/**
 * Wraps one section in content-visibility so the browser skips its layout
 * and paint until it nears the viewport. `estimate` is that section's rough
 * height — the browser uses it to keep the scrollbar honest, then replaces
 * it with the real measurement after the first render.
 */
function Deferred({
  children,
  estimate,
}: {
  children: React.ReactNode;
  estimate: number;
}) {
  return (
    <div className="cv-auto" style={{ containIntrinsicSize: `auto ${estimate}px` }}>
      {children}
    </div>
  );
}

export default function App() {
  return (
    <>
      <BootSequence />
      <SmoothScroll />
      <Atmosphere />
      <Nav />

      <main id="top">
        {/* Hero paints immediately — never deferred. */}
        <Hero />

        <Deferred estimate={1500}>
          <CommandCenter />
        </Deferred>
        <Deferred estimate={900}>
          <AgentTownSection />
        </Deferred>
        <Deferred estimate={900}>
          <LiveTasks />
        </Deferred>
        <Deferred estimate={800}>
          <VoiceSection />
        </Deferred>
        <Deferred estimate={1100}>
          <Features />
        </Deferred>
        <Deferred estimate={1200}>
          <FreeSection />
        </Deferred>
        <Deferred estimate={1000}>
          <Faq />
        </Deferred>
        <Deferred estimate={700}>
          <FinalCta />
        </Deferred>
      </main>

      <Footer />

      <Suspense fallback={null}>
        <CommandPalette />
        <DownloadModal />
        <LegalModal />
      </Suspense>
    </>
  );
}
