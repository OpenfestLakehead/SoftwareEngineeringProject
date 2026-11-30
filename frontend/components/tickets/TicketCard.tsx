"use client";

import Link from "next/link";
import type { EventResponse } from "@/lib/api/events";
import type { Reservation } from "@/lib/api/rsvps";
import {
  buildGoogleMapsUrl,
  formatAgeRestriction,
  formatEventPrice,
  formatTicketRef,
} from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  MapPinIcon,
  QrCodeIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface TicketCardProps {
  reservation: Reservation;
  event?: EventResponse;
  onViewPass: () => void;
}

export default function TicketCard({
  reservation,
  event,
  onViewPass,
}: TicketCardProps) {
  const ticketRef = formatTicketRef(reservation.rsvpId);
  const createdDate = new Date(reservation.createdAt);
  const dayNumber = createdDate.getDate();
  const monthYear = createdDate
    .toLocaleDateString(undefined, { month: "short", year: "2-digit" })
    .toUpperCase();

  return (
    <article className="bg-white rounded-3xl border border-[#EAE5DE] overflow-hidden shadow-sm hover:shadow-md transition-all relative">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Stub: Cover Art + Date */}
        <div className="lg:col-span-4 p-6 bg-[#F9F2ED] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EAE5DE]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFDBCA] text-[#783200] font-mono text-[10px] font-bold tracking-widest uppercase">
                {event ? formatAgeRestriction(event.ageRestriction) : "RSVP PASS"}
              </span>
              <span className="font-mono text-[11px] text-[#747687]">
                EVENT #{reservation.eventId}
              </span>
            </div>

            <div className="w-full aspect-video rounded-2xl overflow-hidden relative shadow-inner bg-[#F3EDE7]">
              <EventCoverArt
                eventId={reservation.eventId}
                title={reservation.eventTitle}
                city={event?.city}
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 text-white font-mono text-[11px] font-semibold">
                {event?.city || "Outdoor Gathering"}
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 flex items-baseline justify-between border-t border-[#EAE5DE]">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                RESERVED
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-serif text-3xl text-[#1D1B18]">
                  {dayNumber}
                </span>
                <span className="font-display-serif text-lg text-[#444655]">
                  {monthYear}
                </span>
              </div>
            </div>

            {event && (
              <div className="text-right">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                  CAPACITY
                </span>
                <span className="font-mono text-sm font-semibold text-[#1D1B18]">
                  {event.capacity.toLocaleString()} spots
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Perforated Notch Divider on Desktop */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute left-[33.333%] top-0 bottom-0 -ml-3 pointer-events-none z-10"
        >
          <div className="w-6 h-6 rounded-full bg-[#FAF8F5] -mt-3 border-b border-[#EAE5DE]" />
          <div className="h-[calc(100%-24px)] w-px mx-auto border-r-2 border-dashed border-[#D5CEC4]" />
          <div className="w-6 h-6 rounded-full bg-[#FAF8F5] -mb-3 border-t border-[#EAE5DE]" />
        </div>

        {/* Center Body: Details, Status, Venue */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <TicketStatusBadge status="ACTIVE" />
              <span className="font-mono text-[11px] text-[#747687]">
                CONFIRMED RESERVATION
              </span>
            </div>

            <Link href={`/events/${reservation.eventId}`} className="block group">
              <h2 className="font-display-serif text-3xl text-[#1D1B18] group-hover:text-[#0038C4] transition-colors leading-tight">
                {reservation.eventTitle}
              </h2>
            </Link>

            {event?.description && (
              <p className="text-sm text-[#444655] line-clamp-2">
                {event.description}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#EAE5DE]">
            {event?.location ? (
              <a
                href={buildGoogleMapsUrl(event.location)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0038C4] hover:underline group"
              >
                <MapPinIcon className="w-4 h-4 shrink-0" />
                <span>{event.location}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#747687]">
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Registered on {createdDate.toLocaleDateString()}</span>
              </span>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono text-[#444655]">
              <span className="inline-flex items-center gap-1.5 break-all">
                <UsersIcon className="w-3.5 h-3.5 text-[#747687] shrink-0" />
                <span>{reservation.attendeeEmail}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Action Stub */}
        <div className="lg:col-span-3 p-6 bg-[#F3EDE7] flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#EAE5DE] gap-6">
          <div className="space-y-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#747687] block">
                ADMISSION VALUE
              </span>
              <span className="font-mono text-xl font-bold text-[#1D1B18]">
                {event ? formatEventPrice(event.price) : "Free RSVP"}
              </span>
            </div>

            <div className="font-mono text-xs text-[#747687] pt-1">
              REF:{" "}
              <span className="text-[#1D1B18] font-bold">{ticketRef}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onViewPass}
              className="w-full py-3 px-4 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <QrCodeIcon className="w-4 h-4" />
              <span>View Entry Pass</span>
            </button>

            <Link
              href={`/events/${reservation.eventId}`}
              className="w-full py-2 text-center text-xs font-semibold text-[#444655] hover:text-[#1D1B18] inline-flex items-center justify-center gap-1 transition-colors"
            >
              <span>Event Details</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
