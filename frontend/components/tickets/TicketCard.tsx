"use client";

import { useState } from "react";
import Link from "next/link";
import type { EventResponse } from "@/lib/api/events";
import type { TicketResponse } from "@/lib/api/tickets";
import {
  buildGoogleMapsUrl,
  formatAgeRestriction,
  formatEventDateParts,
  formatEventPrice,
  formatEventStartTime,
} from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  MapPinIcon,
  QrCodeIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface TicketCardProps {
  ticket: TicketResponse;
  event?: EventResponse;
  onViewPass: () => void;
  onCancelTicket: (ticketCode: string) => Promise<void>;
  onDeleteTicket: (ticketCode: string) => Promise<void>;
}

export default function TicketCard({
  ticket,
  event,
  onViewPass,
  onCancelTicket,
  onDeleteTicket,
}: TicketCardProps) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const eventStart = ticket.eventStartTime || event?.startTime;
  const eventDateParts = formatEventDateParts(eventStart);

  const issuedDate = new Date(ticket.issuedAt);
  const dayNumber = issuedDate.getDate();
  const monthYear = issuedDate
    .toLocaleDateString(undefined, { month: "short", year: "2-digit" })
    .toUpperCase();

  const formattedCheckedInDate = ticket.checkedInAt
    ? new Date(ticket.checkedInAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const isCancelled = ticket.status === "CANCELLED";
  const canCancel = ticket.status === "ACTIVE";
  const canDelete = ticket.status !== "CHECKED_IN";
  const venueLocation = ticket.eventLocation || event?.location || "";

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      await onCancelTicket(ticket.ticketCode);
    } finally {
      setIsCancelling(false);
      setConfirmingCancel(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteTicket(ticket.ticketCode);
    } finally {
      setIsDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <article
      className={`bg-white rounded-3xl border border-[#EAE5DE] overflow-hidden shadow-sm hover:shadow-md transition-all relative ${
        isCancelled ? "opacity-75" : ""
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Stub: Cover Art + Date */}
        <div className="lg:col-span-4 p-6 bg-[#F9F2ED] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EAE5DE]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFDBCA] text-[#783200] font-mono text-[10px] font-bold tracking-widest uppercase">
                {event ? formatAgeRestriction(event.ageRestriction) : "ENTRY PASS"}
              </span>
              <span className="font-mono text-[11px] text-[#747687]">
                EVENT #{ticket.eventId}
              </span>
            </div>

            <div
              className={`w-full aspect-video rounded-2xl overflow-hidden relative shadow-inner bg-[#F3EDE7] ${
                isCancelled ? "grayscale" : ""
              }`}
            >
              <EventCoverArt
                eventId={ticket.eventId}
                title={ticket.eventTitle}
                city={event?.city}
                imageUrl={event?.imageUrl}
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 text-white font-mono text-[11px] font-semibold truncate max-w-[90%]">
                {event?.city || venueLocation || "Outdoor Gathering"}
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 flex items-baseline justify-between border-t border-[#EAE5DE]">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                {eventDateParts ? "EVENT DATE" : "ISSUED"}
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display-serif text-3xl text-[#1D1B18]">
                  {eventDateParts ? eventDateParts.day : dayNumber}
                </span>
                <span className="font-display-serif text-lg text-[#444655]">
                  {eventDateParts ? eventDateParts.monthYear : monthYear}
                </span>
              </div>
              {eventDateParts && (
                <span className="font-mono text-[11px] font-semibold text-[#0038C4]">
                  {eventDateParts.time}
                </span>
              )}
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
              <TicketStatusBadge
                status={ticket.status}
                eventStatus={ticket.eventStatus}
              />
              <span className="font-mono text-[11px] text-[#747687]">
                {ticket.status === "CHECKED_IN" && formattedCheckedInDate
                  ? `ADMITTED ${formattedCheckedInDate.toUpperCase()}`
                  : ticket.status === "CANCELLED"
                    ? "PASS REVOKED"
                    : "CONFIRMED RESERVATION"}
              </span>
            </div>

            <Link href={`/events/${ticket.eventId}`} className="block group">
              <h2
                className={`font-display-serif text-3xl text-[#1D1B18] group-hover:text-[#0038C4] transition-colors leading-tight ${
                  isCancelled ? "line-through text-[#747687]" : ""
                }`}
              >
                {ticket.eventTitle}
              </h2>
            </Link>

            {(ticket.eventDescription || event?.description) && (
              <p className="text-sm text-[#444655] line-clamp-2">
                {ticket.eventDescription || event?.description}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#EAE5DE]">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#444655]">
              <CalendarIcon className="w-3.5 h-3.5 text-[#0038C4] shrink-0" />
              <span>
                {eventStart
                  ? `Starts ${formatEventStartTime(eventStart)}`
                  : `Issued on ${issuedDate.toLocaleDateString()}`}
              </span>
            </div>

            {venueLocation && (
              <div>
                <a
                  href={buildGoogleMapsUrl(venueLocation)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0038C4] hover:underline group"
                >
                  <MapPinIcon className="w-4 h-4 shrink-0" />
                  <span>{venueLocation}</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            )}

            {ticket.attendeeEmail && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono text-[#444655]">
                <span className="inline-flex items-center gap-1.5 break-all">
                  <UsersIcon className="w-3.5 h-3.5 text-[#747687] shrink-0" />
                  <span>{ticket.attendeeEmail}</span>
                </span>
              </div>
            )}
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
              <span className="text-[#1D1B18] font-bold">
                {ticket.ticketCode}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onViewPass}
              className="w-full py-3 px-4 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <QrCodeIcon className="w-4 h-4" />
              <span>
                {ticket.status === "CHECKED_IN"
                  ? "View Redeemed Pass"
                  : "View Entry Pass"}
              </span>
            </button>

            {canCancel && (
              <button
                type="button"
                disabled={isCancelling || confirmingCancel || isDeleting}
                onClick={() => {
                  setConfirmingDelete(false);
                  setConfirmingCancel(true);
                }}
                className="w-full py-1.5 text-center text-xs font-semibold text-[#747687] hover:text-[#B91C1C] transition-colors disabled:opacity-50"
              >
                Cancel Ticket
              </button>
            )}

            {/* {canDelete && (
              <button
                type="button"
                disabled={isDeleting || confirmingDelete || isCancelling}
                onClick={() => {
                  setConfirmingCancel(false);
                  setConfirmingDelete(true);
                }}
                className="w-full py-1.5 text-center text-xs font-semibold text-[#B91C1C] hover:underline inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <TrashIcon className="w-3.5 h-3.5" />
                <span>Delete Ticket</span>
              </button>
            )} */}

            <Link
              href={`/events/${ticket.eventId}`}
              className="w-full py-1.5 text-center text-xs font-semibold text-[#444655] hover:text-[#1D1B18] inline-flex items-center justify-center gap-1 transition-colors"
            >
              <span>Event Details</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 2-Step Inline Cancel Confirmation Bar */}
      {confirmingCancel && (
        <div
          role="alert"
          className="border-t border-[#FECACA] bg-[#FEF2F2] px-6 sm:px-8 py-4"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertCircleIcon className="w-5 h-5 text-[#B91C1C] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#1D1B18]">
                  Are you sure you want to cancel this ticket?
                </p>
                <p className="text-xs text-[#444655]">
                  This entry pass will be permanently marked cancelled and
                  invalid for gate entry.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setConfirmingCancel(false)}
                className="flex-1 sm:flex-none px-4 py-2 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
              >
                Keep Ticket
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="flex-1 sm:flex-none px-5 py-2 rounded-full bg-[#EF4444] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Yes, Cancel Ticket"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 2-Step Inline Delete Confirmation Bar */}
      {confirmingDelete && (
        <div
          role="alert"
          className="border-t border-[#FECACA] bg-[#FEF2F2] px-6 sm:px-8 py-4"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertCircleIcon className="w-5 h-5 text-[#B91C1C] shrink-0" />
              <div>
                <p className="text-sm font-bold text-[#1D1B18]">
                  Delete ticket {ticket.ticketCode} permanently?
                </p>
                <p className="text-xs text-[#444655]">
                  {ticket.status === "ACTIVE"
                    ? "Removing an active ticket also cancels your reservation and frees your spot."
                    : "This ticket will be permanently removed from your dashboard."}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 sm:flex-none px-4 py-2 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
              >
                Keep Pass
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 sm:flex-none px-5 py-2 rounded-full bg-[#EF4444] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete Ticket"}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
