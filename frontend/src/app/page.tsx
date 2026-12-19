import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { StatsBar } from "@/components/StatsBar";
import { TournamentHighlights } from "@/components/TournamentHighlights";
import { FeaturesSection } from "@/components/FeaturesSection";
import { WorkflowBanner } from "@/components/WorkflowBanner";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <StatsBar />
        <TournamentHighlights />
        <FeaturesSection />
        <WorkflowBanner />
      </main>
      <Footer />
    </div>
  );
}
