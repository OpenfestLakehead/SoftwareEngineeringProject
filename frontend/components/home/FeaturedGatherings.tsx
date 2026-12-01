import Link from "next/link";
import { getPublishedEvents, type EventResponse } from "@/lib/api/events";
import {
  formatAgeRestriction,
  formatEventPrice,
  formatEventStartTime,
} from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import { ArrowRightIcon, CalendarIcon, MapPinIcon } from "@/components/ui/Icons";

export default async function FeaturedGatherings() {
  let events: EventResponse[] = [];

  try {
    const all = await getPublishedEvents();
    events = all.slice(0, 3);
  } catch {
    events = [];
  }

  return (
    <section className="relative w-full py-16 lg:py-24 bg-[#FAF8F5]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FD761A]">
              02 — Upcoming Season
            </span>
            <h2 className="font-display-serif text-3xl lg:text-4xl text-[#1D1B18] mt-1 font-normal">
              Featured Outdoor Gatherings
            </h2>
          </div>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0038C4] hover:underline transition-colors"
          >
            <span>View All Events</span>
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>

        {events.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#E7E1DC] p-10 text-center shadow-sm">
            <p className="font-mono text-xs uppercase tracking-widest text-[#747687]">
              Season Roster
            </p>
            <h3 className="font-display-serif text-3xl text-[#1D1B18] mt-2">
              Open Skies Await Your Gathering
            </h3>
            <p className="text-sm text-[#444655] max-w-md mx-auto mt-2">
              Explore upcoming community listings or publish the first outdoor
              event of the season from your Creator Studio.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/events"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1D1B18] text-white text-sm font-semibold hover:bg-[#0038C4] transition-colors"
              >
                <span>Browse Events Directory</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/events/create"
                className="px-6 py-3 rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] text-sm font-semibold hover:bg-[#F9F2ED] transition-colors"
              >
                Host a Gathering
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {events.map((evt, index) => {
              const colSpanClass =
                events.length === 1
                  ? "lg:col-span-12"
                  : events.length === 2
                    ? "lg:col-span-6"
                    : index === 0
                      ? "lg:col-span-5"
                      : index === 1
                        ? "lg:col-span-4"
                        : "lg:col-span-3";

              const isFree = Number(evt.price) === 0;

              return (
                <Link
                  key={evt.id}
                  href={`/events/${evt.id}`}
                  className={`${colSpanClass} group rounded-2xl bg-white border border-[#E7E1DC] overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col`}
                >
                  <div className="relative h-56 w-full overflow-hidden bg-[#F3EDE7]">
                    <EventCoverArt
                      eventId={evt.id}
                      title={evt.title}
                      city={evt.city}
                      imageUrl={evt.imageUrl}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span
                        className={`px-3 py-1 rounded-full bg-white/95 backdrop-blur-md font-mono text-xs font-bold uppercase shadow-sm ${
                          isFree ? "text-[#00704C]" : "text-[#9D4300]"
                        }`}
                      >
                        {formatEventPrice(evt.price)}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#1D1B18]/80 backdrop-blur-md text-white font-mono text-[11px] font-semibold uppercase">
                        {formatAgeRestriction(evt.ageRestriction)}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col justify-between flex-1 gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#747687]">
                        <MapPinIcon className="w-3.5 h-3.5 text-[#FD761A] shrink-0" />
                        <span className="truncate">{evt.city || evt.location}</span>
                      </div>
                      <h3 className="font-display-serif text-2xl text-[#1D1B18] mt-1.5 group-hover:text-[#0038C4] transition-colors font-normal leading-snug line-clamp-2">
                        {evt.title}
                      </h3>
                      <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-[#444655]">
                        <CalendarIcon className="w-3.5 h-3.5 text-[#0038C4] shrink-0" />
                        <span>{formatEventStartTime(evt.startTime)}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#F3EDE7]">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                        <span className="font-mono text-xs font-semibold text-[#444655]">
                          {evt.capacity.toLocaleString()} spots
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs uppercase tracking-wider font-bold text-[#0038C4] group-hover:translate-x-0.5 transition-transform">
                        <span>{isFree ? "Reserve Pass" : "View Event"}</span>
                        <ArrowRightIcon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
