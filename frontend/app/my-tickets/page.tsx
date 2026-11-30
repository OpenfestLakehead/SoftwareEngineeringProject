import type { Metadata } from "next";
import MyTicketsView from "@/components/tickets/MyTicketsView";

export const metadata: Metadata = {
  title: "My Tickets | OpenFest",
  description: "View your confirmed entry passes and event reservations.",
};

export default function MyTicketsPage() {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5] pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-10">
        <MyTicketsView />
      </div>
    </main>
  );
}
