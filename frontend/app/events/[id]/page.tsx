import { Suspense } from "react";
import Link from "next/link";
import { getEventByIdAction, type EventResponse } from "@/lib/api/events";
import EventDetailView from "@/components/events/EventDetailView";
import { AlertCircleIcon, ArrowLeftIcon } from "@/components/ui/Icons";

interface EventDetailsPageProps {
  params: Promise<{ id: string }>;
}

function EventDetailsSkeleton() {
  return (
    <main className="min-h-[60vh] bg-[#FAF8F5] flex flex-col items-center justify-center px-6 py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
      <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#747687]">
        Loading gathering details...
      </p>
    </main>
  );
}

function EventUnavailableView({ message }: { message: string }) {
  return (
    <main className="min-h-[60vh] bg-[#FAF8F5] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 text-center shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto">
          <AlertCircleIcon className="w-6 h-6" />
        </div>
        <h1 className="font-display-serif text-3xl text-[#1D1B18]">
          Gathering Unavailable
        </h1>
        <p role="alert" className="text-sm text-[#444655]">
          {message}
        </p>
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#1D1B18] text-white text-xs font-bold hover:bg-[#0038C4] transition-colors"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Back to Explore Events</span>
        </Link>
      </div>
    </main>
  );
}

async function EventDetailsContent({ params }: EventDetailsPageProps) {
  const { id } = await params;
  const eventId = Number(id);
  const isValidId = Number.isSafeInteger(eventId) && eventId > 0;

  if (!isValidId) {
    return <EventUnavailableView message="Invalid event ID." />;
  }

  let event: EventResponse | null = null;
  let error = "";

  try {
    event = await getEventByIdAction(eventId);
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load event.";
  }

  if (error || !event) {
    return <EventUnavailableView message={error || "Event not found."} />;
  }

  return <EventDetailView event={event} />;
}

export default function EventDetailsPage({ params }: EventDetailsPageProps) {
  return (
    <Suspense fallback={<EventDetailsSkeleton />}>
      <EventDetailsContent params={params} />
    </Suspense>
  );
}
