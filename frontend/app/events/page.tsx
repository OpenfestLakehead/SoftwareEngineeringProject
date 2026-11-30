import { Suspense } from "react";
import Link from "next/link";
import {
  buildPublishedEventsQueryString,
  getPublishedEvents,
  type AgeRestriction,
  type EventResponse,
  type PublishedEventsQuery,
} from "@/lib/api/events";
import EventCard from "@/components/events/EventCard";
import EventDetailModal from "@/components/events/EventDetailModal";
import EventFilterBar from "@/components/events/EventFilterBar";
import { PlusIcon } from "@/components/ui/Icons";

interface ExploreEventsSearchParams {
  q?: string;
  city?: string;
  freeOnly?: string;
  maxPrice?: string;
  ageRestriction?: string;
  eventId?: string;
}

interface ExploreEventsPageProps {
  searchParams: Promise<ExploreEventsSearchParams>;
}

function EventsFeedSkeleton() {
  return (
    <div className="mt-8 space-y-8">
      <div className="h-40 rounded-3xl bg-white border border-[#EAE5DE] animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-96 rounded-3xl bg-white border border-[#EAE5DE] animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

async function ExploreEventsContent({ searchParams }: ExploreEventsPageProps) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const city = params.city?.trim() ?? "";
  const freeOnly = params.freeOnly === "true";
  const maxPrice = freeOnly ? "" : (params.maxPrice?.trim() ?? "");
  const ageRestriction = (params.ageRestriction?.trim() ?? "") as
    | AgeRestriction
    | "";

  const query: PublishedEventsQuery = {
    q,
    city,
    freeOnly,
    maxPrice,
    ageRestriction,
  };
  const filterQuery = buildPublishedEventsQueryString(query);
  const hasActiveFilters = filterQuery.length > 0;

  let events: EventResponse[] = [];
  let loadError: string | null = null;

  try {
    events = await getPublishedEvents(query);
  } catch (err: unknown) {
    loadError =
      err instanceof Error
        ? err.message
        : "Unable to load published events right now.";
  }

  const parsedId = params.eventId
    ? Number.parseInt(params.eventId, 10)
    : Number.NaN;
  const selectedEvent = Number.isNaN(parsedId)
    ? undefined
    : events.find((evt) => evt.id === parsedId);

  return (
    <>
      <EventFilterBar
        key={filterQuery}
        initialQuery={q}
        initialCity={city}
        initialFreeOnly={freeOnly}
        initialMaxPrice={maxPrice}
        initialAgeRestriction={ageRestriction}
        resultCount={events.length}
      />

      {loadError ? (
        <div className="mt-8 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#B91C1C]">
          <p className="font-semibold">Unable to load events</p>
          <p className="mt-1">{loadError}</p>
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 text-center py-16 px-6 rounded-3xl border border-[#EAE5DE] bg-white shadow-sm">
          <h2 className="font-display-serif text-3xl text-[#1D1B18]">
            {hasActiveFilters
              ? "No gatherings matched your filters"
              : "No published gatherings yet"}
          </h2>
          <p className="mt-2 text-sm text-[#444655] max-w-md mx-auto">
            {hasActiveFilters
              ? "Try broadening your search keywords, clearing the city filter, or adjusting your price cap."
              : "Check back soon for upcoming outdoor events across the community."}
          </p>
          {hasActiveFilters && (
            <div className="mt-6">
              <Link
                href="/events"
                className="inline-flex items-center px-6 py-2.5 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white transition-colors"
              >
                Clear All Filters
              </Link>
            </div>
          )}
        </div>
      ) : (
        <section className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {events.map((evt) => (
            <EventCard
              key={evt.id}
              event={evt}
              filterQuery={filterQuery || undefined}
            />
          ))}
        </section>
      )}

      {selectedEvent && (
        <Suspense fallback={null}>
          <EventDetailModal event={selectedEvent} />
        </Suspense>
      )}
    </>
  );
}

export default function ExploreEventsPage({
  searchParams,
}: ExploreEventsPageProps) {
  return (
    <main className="w-full min-h-screen bg-[#FAF8F5] text-[#1D1B18] pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-10 lg:py-14">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#EAE5DE]">
          <div className="space-y-3 max-w-3xl">
            <h1 className="font-display-serif text-4xl sm:text-5xl lg:text-6xl text-[#1D1B18] tracking-tight font-normal leading-[1.06]">
              Explore Gatherings &amp;{" "}
              <span className="italic text-[#0038C4]">Open Air</span>{" "} Experiences
            </h1>
            <p className="text-base sm:text-lg text-[#444655] max-w-2xl leading-relaxed">
              Discover outdoor concerts, cultural festivals, and community gatherings happening across Ontario
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-end">
            <Link
              href="/events/create"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors shadow-sm"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span>Create Event</span>
            </Link>
          </div>
        </header>

        <Suspense fallback={<EventsFeedSkeleton />}>
          <ExploreEventsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
