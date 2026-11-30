import type { Metadata } from "next";
import CreatorDashboard from "@/components/dashboard/CreatorDashboard";

export const metadata: Metadata = {
  title: "Creator Dashboard | OpenFest",
  description: "Manage your outdoor gatherings and inspect attendee manifests",
};

export default function DashboardPage() {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5] pb-20">
      <div className="max-w-7xl mx-auto py-10 px-6 lg:px-12">
        <CreatorDashboard />
      </div>
    </main>
  );
}
