"use client";

import { useState } from "react";
import Link from "next/link";
import type { EventResponse } from "@/lib/api/events";
import {
  buildGoogleMapsUrl,
  formatAgeRestriction,
} from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import { EventStatusBadge } from "@/components/ui/StatusBadge";
import RsvpButton from "@/components/events/RsvpButton";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  LockIcon,
  MapPinIcon,
  ShareIcon,
  ShieldCheckIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface EventDetailViewProps {
  event: EventResponse;
}

export default function EventDetailView({ event }: EventDetailViewProps) {
  const [copied, setCopied] = useState(false);

  const isFree = Number(event.price) === 0;
  const isPublished = event.status === "PUBLISHED";

  const organizerInitial = event.creatorEmail
    ? event.creatorEmail.charAt(0).toUpperCase()
    : "O";

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="w-full bg-[#FAF8F5] pb-20">
      {/* Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-8 pb-4 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#444655]">
          <Link href="/events" className="hover:text-[#0038C4] transition-colors">
            Events
          </Link>
          <span className="text-[#C4C5D8]">/</span>
          <span className="text-[#747687]">{event.city || "Outdoor"}</span>
          <span className="text-[#C4C5D8]">/</span>
          <span className="text-[#1D1B18] font-semibold truncate max-w-[220px] sm:max-w-md">
            {event.title}
          </span>
        </nav>

        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#444655] hover:text-[#1D1B18] transition-colors"
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Back to Explore</span>
        </Link>
      </div>

      {/* 2-Column Editorial Layout */}
      <section className="max-w-7xl mx-auto px-6 lg:px-12 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT COLUMN (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            {/* Hero Visual Frame */}
            <div className="relative w-full h-[320px] sm:h-[420px] rounded-3xl overflow-hidden bg-[#F3EDE7] border border-[#EAE5DE] shadow-md">
              <EventCoverArt
                eventId={event.id}
                title={event.title}
                city={event.city}
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

              <div className="absolute top-5 left-5 flex flex-wrap gap-2">
                <EventStatusBadge status={event.status} />
                <span className="bg-[#1D1B18]/85 backdrop-blur-md text-white font-mono text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full">
                  {formatAgeRestriction(event.ageRestriction)}
                </span>
              </div>

              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-white font-mono text-xs">
                <span className="bg-black/45 backdrop-blur-md px-3 py-1 rounded-full">
                  {event.city || "Open-Air Venue"}
                </span>
              </div>
            </div>

            {/* Title & Metadata Strip */}
            <div className="space-y-5">
              <h1 className="font-display-serif text-4xl sm:text-5xl text-[#1D1B18] tracking-tight leading-[1.08] font-normal">
                {event.title}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-[#EAE5DE]">
                <div className="flex items-start gap-3">
                  <CalendarIcon className="w-5 h-5 text-[#0038C4] shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                      Published
                    </span>
                    <span className="text-sm font-semibold text-[#1D1B18]">
                      {new Date(event.createdAt).toLocaleDateString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPinIcon className="w-5 h-5 text-[#0038C4] shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
                      Venue Location
                    </span>
                    <a
                      href={buildGoogleMapsUrl(event.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-[#0038C4] hover:underline inline-flex items-center gap-1"
                    >
                      <span>{event.location}</span>
                      <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Organizer Card */}
            {event.creatorEmail && (
              <div className="bg-[#F9F2ED] border border-[#EAE5DE] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#1D1B18] text-white flex items-center justify-center font-display-serif text-2xl shrink-0">
                    {organizerInitial}
                  </div>
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                      Event Organizer
                    </span>
                    <p className="font-mono text-sm font-semibold text-[#1D1B18] truncate">
                      {event.creatorEmail}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] font-mono text-[11px] font-bold self-start sm:self-center">
                  <ShieldCheckIcon className="w-3.5 h-3.5" />
                  <span>VERIFIED HOST</span>
                </span>
              </div>
            )}

            {/* Description */}
            <div className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-widest text-[#747687]">
                About This Gathering
              </h2>
              <p className="text-base sm:text-lg text-[#1D1B18] leading-relaxed whitespace-pre-line">
                {event.description ||
                  "Details for this outdoor gathering are listed by the host above."}
              </p>
            </div>

            {/* Gathering Protocols */}
            <div className="bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-8 shadow-sm space-y-5">
              <h2 className="font-display-serif text-2xl text-[#1D1B18]">
                Gathering Details &amp; Policies
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#F3EDE7] flex items-center justify-center text-[#0038C4]">
                    <ShieldCheckIcon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1D1B18]">
                    Age Policy
                  </h3>
                  <p className="text-xs text-[#444655] leading-relaxed">
                    Admission is set to{" "}
                    <strong>{formatAgeRestriction(event.ageRestriction)}</strong>{" "}
                    as specified by the organizer.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#F3EDE7] flex items-center justify-center text-[#0038C4]">
                    <UsersIcon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1D1B18]">
                    Capacity Limit
                  </h3>
                  <p className="text-xs text-[#444655] leading-relaxed">
                    Venue capacity is capped at{" "}
                    <strong>{event.capacity.toLocaleString()}</strong> total
                    attendees.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#F3EDE7] flex items-center justify-center text-[#0038C4]">
                    <MapPinIcon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1D1B18]">
                    Venue Directions
                  </h3>
                  <p className="text-xs text-[#444655] leading-relaxed">
                    Tap the venue address above to open coordinates directly in
                    Google Maps.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (5 Cols) Sticky Reservation Card */}
          <div className="lg:col-span-5">
            <aside className="lg:sticky lg:top-24 bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#1D1B18] tracking-tight">
                    {isFree ? "Free RSVP" : `$${Number(event.price).toFixed(2)}`}
                  </span>
                  {!isFree && (
                    <span className="font-mono text-xs uppercase text-[#444655] ml-1.5 font-bold">
                      CAD
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-[#747687] uppercase tracking-wider">
                  Per Guest
                </span>
              </div>

              {/* Capacity Box */}
              <div className="bg-[#F9F2ED] border border-[#EAE5DE] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-semibold text-[#1D1B18] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                    <span>Event Capacity</span>
                  </span>
                  <span className="font-bold text-[#1D1B18]">
                    {event.capacity.toLocaleString()} spots
                  </span>
                </div>
                
              </div>

              {/* Action */}
              {isPublished ? (
                <RsvpButton eventId={event.id} price={event.price} />
              ) : (
                <div className="rounded-2xl border border-[#EAE5DE] bg-[#F9F2ED] p-4 text-xs text-[#444655] leading-relaxed">
                  {`Registrations are currently unavailable because this event status is ${event.status}.`}
                </div>
              )}

              {/* Auxiliary Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {event.location?.trim() && (
                  <a
                    href={buildGoogleMapsUrl(event.location)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#BFDBFE] font-mono text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <MapPinIcon className="w-3.5 h-3.5" />
                    <span>Get Directions</span>
                    <ArrowUpRightIcon className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 py-2.5 px-4 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] font-mono text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <CheckCircleIcon className="w-3.5 h-3.5 text-[#00704C]" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <ShareIcon className="w-3.5 h-3.5" />
                      <span>Share Event</span>
                    </>
                  )}
                </button>
              </div>

              {/* Trust Notes */}
              <div className="pt-4 border-t border-[#EAE5DE] space-y-2.5 text-xs font-mono text-[#444655]">
                <div className="flex items-center gap-2.5">
                  <TicketIcon className="w-4 h-4 text-[#005539] shrink-0" />
                  <span>Instant scannable QR pass in My Tickets</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <LockIcon className="w-4 h-4 text-[#005539] shrink-0" />
                  <span>CSRF-protected session reservation</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
