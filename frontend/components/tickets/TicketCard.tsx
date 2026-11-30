"use client";

import { useState } from "react";
import Link from "next/link";
import type { TicketResponse } from "@/lib/api/tickets";
import { buildGoogleMapsUrl } from "@/lib/helpers/events";
import EventCoverArt from "@/components/ui/EventCoverArt";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  MapPinIcon,
  QrCodeIcon,
  UsersIcon,
} from "@/components/ui/Icons";

interface TicketCardProps {
  ticket: TicketResponse;
  onSelectTicket: (ticket: TicketResponse) => void;
  onCancelTicket: (ticketCode: string) => Promise<void>;
}

export default function TicketCard({
  ticket,
  onSelectTicket,
  onCancelTicket,
}: TicketCardProps) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      await onCancelTicket(ticket.ticketCode);
    } finally {
      setIsCancelling(false);
      setConfirmingCancel(false);
    }
  };

  return (
    <article
      className={`bg-white rounded-3xl border border-[#EAE5DE] overflow-hidden shadow-sm hover:shadow-md transition-all relative ${
        isCancelled ? "opacity-75" : ""
      }`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Stub: Cover Art + Issued Date */}
        <div className="lg:col-span-4 p-6 bg-[#F9F2ED] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EAE5DE]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#FFDBCA] text-[#783200] font-mono text-[10px] font-bold tracking-widest uppercase">
                EVENT #{ticket.eventId}
              </span>
              <span className="font-mono text-[11px] text-[#747687]">
                {ticket.eventStatus}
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
                className="w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 text-white font-mono text-[11px] font-semibold truncate max-w-[90%]">
                {ticket.eventLocation || "Outdoor Venue"}
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 flex items-baseline justify-between border-t border-[#EAE5DE]">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                ISSUED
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

            <div className="text-right">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#747687] block">
                PASS STATUS
              </span>
              <span
                className={`font-mono text-xs font-bold ${
                  ticket.status === "CHECKED_IN"
                    ? "text-[#1D4ED8]"
                    : ticket.status === "CANCELLED"
                      ? "text-[#B91C1C]"
                      : "text-[#047857]"
                }`}
              >
                {ticket.status === "CHECKED_IN"
                  ? "SCANNED"
                  : ticket.status === "CANCELLED"
                    ? "VOID"
                    : "VALID"}
              </span>
            </div>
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

            {ticket.eventDescription && (
              <p className="text-sm text-[#444655] line-clamp-2">
                {ticket.eventDescription}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#EAE5DE]">
            {ticket.eventLocation?.trim() ? (
              <a
                href={buildGoogleMapsUrl(ticket.eventLocation)}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in Google Maps"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0038C4] hover:underline group"
              >
                <MapPinIcon className="w-4 h-4 shrink-0" />
                <span>{ticket.eventLocation}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono text-[#444655]">
              {ticket.attendeeEmail && (
                <span className="inline-flex items-center gap-1.5 break-all">
                  <UsersIcon className="w-3.5 h-3.5 text-[#747687] shrink-0" />
                  <span>{ticket.attendeeEmail}</span>
                </span>
              )}

              {formattedCheckedInDate && (
                <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-semibold">
                  <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Redeemed {formattedCheckedInDate}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Action Stub */}
        <div className="lg:col-span-3 p-6 bg-[#F3EDE7] flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#EAE5DE] gap-6">
          <div className="space-y-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#747687] block">
                TICKET ID
              </span>
              <span className="font-mono text-sm font-bold text-[#1D1B18] break-all">
                {ticket.ticketCode}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onSelectTicket(ticket)}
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
                disabled={isCancelling || confirmingCancel}
                onClick={() => setConfirmingCancel(true)}
                className="w-full py-2 px-4 rounded-full border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] text-xs font-semibold transition-colors disabled:opacity-50"
              >
                Cancel Ticket
              </button>
            )}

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
    </article>
  );
}
