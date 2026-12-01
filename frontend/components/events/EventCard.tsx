import Link from "next/link";
import type { EventResponse } from "@/lib/api/events";
import {
  formatAgeRestriction,
  formatEventPrice,
  formatEventStartTime,
} from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import {
  ArrowRightIcon,
  CalendarIcon,
  MapPinIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface EventCardProps {
  event: EventResponse;
  filterQuery?: string;
}

export default function EventCard({ event, filterQuery }: EventCardProps) {
  const isFree = Number(event.price) === 0;
  const quickPreviewHref = filterQuery
    ? `/events?${filterQuery}&eventId=${event.id}`
    : `/events?eventId=${event.id}`;

  return (
    <article className="group flex flex-col justify-between bg-white rounded-3xl border border-[#EAE5DE] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
      <div>
        {/* Editorial Cover */}
        <Link
          href={`/events/${event.id}`}
          className="block relative w-full h-52 overflow-hidden bg-[#F3EDE7]"
        >
          <EventCoverArt
            eventId={event.id}
            title={event.title}
            city={event.city}
            imageUrl={event.imageUrl}
            className="w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[#1D1B18] font-mono text-[11px] font-bold uppercase tracking-wider shadow-sm">
              {formatAgeRestriction(event.ageRestriction)}
            </span>
          </div>

          <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-1.5 font-mono text-[11px] drop-shadow-sm">
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>{formatEventStartTime(event.startTime)}</span>
            </div>
          </div>
        </Link>

        {/* Body */}
        <div className="p-6 space-y-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#444655]">
            <MapPinIcon className="w-3.5 h-3.5 text-[#FD761A] shrink-0" />
            <span className="truncate" title={event.location}>
              {event.city || event.location}
            </span>
          </div>

          <Link href={`/events/${event.id}`} className="block">
            <h2
              className="font-display-serif text-2xl text-[#1D1B18] group-hover:text-[#0038C4] transition-colors tracking-tight leading-snug line-clamp-1"
              title={event.title}
            >
              {event.title}
            </h2>
          </Link>

          <p className="text-sm text-[#444655] line-clamp-2 leading-relaxed min-h-[2.5rem]">
            {event.description ||
              "Join community guests for this curated outdoor gathering."}
          </p>

          <div className="pt-2 flex items-center justify-between font-mono text-xs text-[#444655]">
            <span className="inline-flex items-center gap-1.5">
              <UsersIcon className="w-3.5 h-3.5 text-[#747687]" />
              <span>{event.capacity.toLocaleString()} capacity</span>
            </span>
            <Link
              href={quickPreviewHref}
              scroll={false}
              className="text-[11px] text-[#747687] hover:text-[#0038C4] underline underline-offset-4 transition-colors"
            >
              Quick Preview
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-[#FAF8F5] border-t border-[#EAE5DE] flex items-center justify-between gap-3">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[#747687]">
            Tier Access
          </span>
          <span
            className={`font-mono text-sm font-bold ${
              isFree ? "text-[#005539]" : "text-[#1D1B18]"
            }`}
          >
            {formatEventPrice(event.price)}
          </span>
        </div>

        <Link
          href={`/events/${event.id}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold tracking-wide transition-colors shadow-sm"
        >
          <span>View Details</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
