"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getTicketByCode, type TicketResponse } from "@/lib/api/tickets";
import { buildGoogleMapsUrl, formatEventStartTime } from "@/lib/helpers/events";
import {
  AlertCircleIcon,
  ArrowUpRightIcon,
  CheckCircleIcon,
  CloseIcon,
  MapPinIcon,
} from "@/components/ui/Icons";

interface EntryPassModalProps {
  ticket: TicketResponse;
  onClose: () => void;
  onTicketUpdated: (updated: TicketResponse) => void;
}

const POLL_INTERVAL_MS = 4000;

export default function EntryPassModal({
  ticket,
  onClose,
  onTicketUpdated,
}: EntryPassModalProps) {
  const [copied, setCopied] = useState(false);
  const [justCheckedIn, setJustCheckedIn] = useState(false);

  const checkTicketStatus = useCallback(async () => {
    if (ticket.status !== "ACTIVE") {
      return;
    }
    try {
      const latest = await getTicketByCode(ticket.ticketCode);
      if (
        latest.status !== ticket.status ||
        latest.eventStatus !== ticket.eventStatus ||
        latest.checkedInAt !== ticket.checkedInAt
      ) {
        if (ticket.status === "ACTIVE" && latest.status === "CHECKED_IN") {
          setJustCheckedIn(true);
        }
        onTicketUpdated(latest);
      }
    } catch {
      // Silently ignore transient polling errors while modal is open
    }
  }, [ticket, onTicketUpdated]);

  useEffect(() => {
    if (ticket.status !== "ACTIVE") {
      return;
    }

    const intervalId = window.setInterval(() => {
      void checkTicketStatus();
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void checkTicketStatus();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [ticket.status, checkTicketStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const venueLabel = ticket.eventLocation?.trim() ?? "";
  const isRedeemed = ticket.status === "CHECKED_IN";
  const isCancelled = ticket.status === "CANCELLED";

  const formattedCheckedInTime = ticket.checkedInAt
    ? new Date(ticket.checkedInAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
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
          {/* Event Title & Issued Date */}
          <div className="space-y-1.5">
            <h2
              id="ticket-modal-title"
              className="font-display-serif text-3xl text-[#1D1B18] tracking-tight leading-snug"
            >
              {ticket.eventTitle}
            </h2>
            {ticket.eventStartTime && (
              <p className="text-xs font-mono font-semibold text-[#0038C4]">
                Starts {formatEventStartTime(ticket.eventStartTime)}
              </p>
            )}
            <p className="text-xs font-mono text-[#747687]">
              Issued{" "}
              {new Date(ticket.issuedAt).toLocaleDateString(undefined, {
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

          {isRedeemed && (
            <div className="p-3 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs flex items-center justify-center gap-2">
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
              <span className="font-semibold">
                {justCheckedIn
                  ? "Gate Scan Confirmed — Welcome In"
                  : formattedCheckedInTime
                    ? `Checked in on ${formattedCheckedInTime}`
                    : "Ticket Already Redeemed"}
              </span>
            </div>
          )}

          {isCancelled && (
            <div className="p-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-center justify-center gap-2">
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
              <span className="font-semibold">
                Ticket Cancelled — Invalid for entry
              </span>
            </div>
          )}

          {/* High-Contrast Pure White Quiet-Zone Container */}
          <div
            className={`relative bg-white rounded-2xl border p-4 w-52 h-52 mx-auto flex items-center justify-center shadow-inner ${
              isRedeemed
                ? "border-[#2563EB]"
                : isCancelled
                  ? "border-[#EF4444] opacity-50"
                  : "border-[#EAE5DE]"
            }`}
          >
            <QRCodeSVG
              value={ticket.ticketCode}
              size={184}
              bgColor="#FFFFFF"
              fgColor="#000000"
              level="M"
              includeMargin
            />
            <div className="absolute inset-2 border border-[#0038C4]/15 rounded-xl pointer-events-none" />
          </div>

          {/* Ticket ID & Sync Status */}
          <div className="space-y-3">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-[#747687]">
                Ticket ID
              </span>
              <div className="mt-1 inline-flex items-center gap-2">
                <p
                  data-testid="ticket-code-display"
                  className="font-mono text-base font-bold text-[#1D1B18] tracking-wider"
                >
                  {ticket.ticketCode}
                </p>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-2.5 py-0.5 rounded-full border border-[#D5CEC4] bg-[#F9F2ED] hover:bg-[#EAE5DE] font-mono text-[10px] font-semibold text-[#444655] transition-colors"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            {ticket.status === "ACTIVE" && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#047857] text-[11px] font-mono font-semibold border border-[#A7F3D0]">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span>Ticket Active</span>
              </div>
            )}

            {ticket.attendeeEmail && (
              <p className="text-xs font-mono text-[#444655] break-all pt-1">
                Passholder: {ticket.attendeeEmail}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
