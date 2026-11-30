"use client";

import { useEffect } from "react";
import type { EventResponse } from "@/lib/api/events";
import type { Reservation } from "@/lib/api/rsvps";
import { buildGoogleMapsUrl, formatTicketRef } from "@/lib/helpers/events";
import {
  ArrowUpRightIcon,
  CloseIcon,
  MapPinIcon,
} from "@/components/ui/Icons";

interface EntryPassModalProps {
  reservation: Reservation;
  event?: EventResponse;
  onClose: () => void;
}

export default function EntryPassModal({
  reservation,
  event,
  onClose,
}: EntryPassModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const ticketId = formatTicketRef(reservation.rsvpId);
  const venueLabel = event?.location || event?.city || "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1D1B18]/45 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-md rounded-3xl border border-[#EAE5DE] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Eyebrow & Close */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-[#EAE5DE]">
          <span className="font-mono uppercase tracking-widest text-xs font-bold text-[#444655]">
            Entry Pass
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entry pass"
            className="w-8 h-8 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] flex items-center justify-center transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-5 text-center">
          {/* Event Title & Registered Date */}
          <div className="space-y-1.5">
            <h2 className="font-display-serif text-3xl text-[#1D1B18] tracking-tight leading-snug">
              {reservation.eventTitle}
            </h2>
            <p className="text-xs font-mono text-[#747687]">
              Reserved{" "}
              {new Date(reservation.createdAt).toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>

          {/* Clickable Venue Location Link (No separate Get Directions button) */}
          {venueLabel && (
            <div>
              <a
                href={buildGoogleMapsUrl(venueLabel)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#0038C4] hover:underline transition-colors"
              >
                <MapPinIcon className="w-4 h-4 shrink-0" />
                <span>{venueLabel}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          )}

          {/* High-Contrast Pure White Quiet-Zone Container */}
          <div className="relative bg-white rounded-2xl border border-[#EAE5DE] p-4 w-52 h-52 mx-auto flex items-center justify-center shadow-inner">
            <svg
              className="w-full h-full text-[#1D1B18]"
              fill="currentColor"
              viewBox="0 0 100 100"
              role="img"
              aria-label={`Digital entry pass visual for ${ticketId}`}
            >
              <rect
                fill="none"
                height="28"
                rx="4"
                stroke="currentColor"
                strokeWidth="6"
                width="28"
                x="5"
                y="5"
              />
              <rect fill="currentColor" height="12" rx="2" width="12" x="13" y="13" />
              <rect
                fill="none"
                height="28"
                rx="4"
                stroke="currentColor"
                strokeWidth="6"
                width="28"
                x="67"
                y="5"
              />
              <rect fill="currentColor" height="12" rx="2" width="12" x="75" y="13" />
              <rect
                fill="none"
                height="28"
                rx="4"
                stroke="currentColor"
                strokeWidth="6"
                width="28"
                x="5"
                y="67"
              />
              <rect fill="currentColor" height="12" rx="2" width="12" x="13" y="75" />

              <rect fill="currentColor" height="6" width="6" x="38" y="7" />
              <rect fill="currentColor" height="6" width="6" x="48" y="7" />
              <rect fill="currentColor" height="6" width="6" x="58" y="7" />
              <rect fill="currentColor" height="6" width="6" x="7" y="38" />
              <rect fill="currentColor" height="6" width="6" x="7" y="48" />
              <rect fill="currentColor" height="6" width="6" x="7" y="58" />
              <rect fill="currentColor" height="8" rx="1" width="8" x="38" y="38" />
              <rect fill="currentColor" height="6" width="6" x="50" y="38" />
              <rect fill="currentColor" height="6" width="12" x="60" y="38" />
              <rect fill="currentColor" height="14" width="6" x="76" y="38" />
              <rect fill="currentColor" height="6" width="18" x="38" y="50" />
              <rect fill="currentColor" height="18" width="6" x="60" y="48" />
              <rect fill="currentColor" height="6" width="16" x="70" y="56" />
              <rect fill="currentColor" height="16" width="8" x="38" y="60" />
              <rect fill="currentColor" height="6" width="6" x="50" y="60" />
              <rect fill="currentColor" height="6" width="14" x="38" y="80" />
              <rect fill="currentColor" height="10" rx="1" width="10" x="56" y="76" />
              <rect fill="currentColor" height="18" width="6" x="70" y="68" />
              <rect fill="currentColor" height="6" width="12" x="80" y="80" />
              <rect fill="currentColor" height="8" width="6" x="86" y="68" />
            </svg>
            <div className="absolute inset-2 border border-[#0038C4]/15 rounded-xl pointer-events-none" />
          </div>

          {/* Ticket ID & Sync Status */}
          <div className="space-y-3">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#747687]">
                Ticket ID
              </span>
              <p className="font-mono text-base font-bold text-[#1D1B18] tracking-wider mt-0.5">
                {ticketId}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#047857] text-[11px] font-mono font-semibold border border-[#A7F3D0]">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span>Live Sync Active</span>
            </div>

            <p className="text-xs font-mono text-[#444655] break-all pt-1">
              Passholder: {reservation.attendeeEmail}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
