import type { Metadata } from "next";
import Link from "next/link";
import EventCreateForm from "@/components/events/EventCreateForm";
import { ArrowLeftIcon } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Create Event | OpenFest",
  description: "Host and publish a new outdoor gathering on OpenFest.",
};

export default function CreateEventPage() {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5] pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-8 md:py-12">
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#444655] hover:text-[#1D1B18] transition-colors mb-4 group"
          >
            <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#EAE5DE]">
            <div>
              <div className="flex items-center gap-2 mb-2 font-mono text-[11px] uppercase tracking-[0.18em]">
                <span className="text-[#0038C4] font-bold">Creator Studio</span>
                <span className="text-[#747687]">/</span>
                <span className="text-[#444655]">Event Publishing</span>
              </div>
              <h1 className="font-display-serif text-4xl md:text-5xl leading-[1.08] text-[#1D1B18] font-normal tracking-tight">
                Create New Event
              </h1>
              <p className="text-sm sm:text-base text-[#444655] mt-2 max-w-2xl">
                Set event details, venue, capacity, and age rules. Save a draft or publish right away.
              </p>
            </div>
          </div>
        </div>

        <EventCreateForm />
      </div>
    </main>
  );
}
