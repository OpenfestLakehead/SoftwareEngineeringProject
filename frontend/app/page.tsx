import { Suspense } from "react";
import HeroSection from "@/components/home/HeroSection";
import ArchitectureShowcase from "@/components/home/ArchitectureShowcase";
import FeaturedGatherings from "@/components/home/FeaturedGatherings";

function FeaturedSkeleton() {
  return (
    <section className="w-full py-16 lg:py-24 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="h-8 w-64 rounded-lg bg-[#EAE5DE] animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-80 rounded-2xl bg-white border border-[#EAE5DE] animate-pulse"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="w-full bg-[#FAF8F5] flex flex-col">
      <HeroSection />
      <ArchitectureShowcase />
      <Suspense fallback={<FeaturedSkeleton />}>
        <FeaturedGatherings />
      </Suspense>
    </main>
  );
}
