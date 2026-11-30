import { Suspense } from "react";
import type { Metadata } from "next";
import GateCheckInConsole from "@/components/gate/GateCheckInConsole";

export const metadata: Metadata = {
  title: "Gate Check-In | OpenFest",
  description:
    "Scan attendee QR passes or perform manual check-in at event entrances.",
};

function GateFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
        Loading gate check-in console...
      </p>
    </div>
  );
}

export default function GateCheckInPage() {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5] pb-20">
      <div className="max-w-7xl mx-auto py-10 px-6 lg:px-12">
        <Suspense fallback={<GateFallback />}>
          <GateCheckInConsole />
        </Suspense>
      </div>
    </main>
  );
}
