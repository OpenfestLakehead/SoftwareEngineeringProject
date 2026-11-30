"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getTicketByCode, type TicketResponse } from "@/lib/api/tickets";
import { buildGoogleMapsUrl } from "@/lib/helpers/events";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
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
  onCancelTicket?: (ticketCode: string) => Promise<void>;
}

const POLL_INTERVAL_MS = 4000;

export default function EntryPassModal({
  ticket,
  onClose,
  onTicketUpdated,
  onCancelTicket,
}: EntryPassModalProps) {
  const [copied, setCopied] = useState(false);
  const [justCheckedIn, setJustCheckedIn] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const handleConfirmCancel = async () => {
    if (!onCancelTicket || isCancelling) return;
    setIsCancelling(true);
    try {
      await onCancelTicket(ticket.ticketCode);
      setConfirmingCancel(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const formattedEventDate = new Date(
    ticket.eventCreatedAt || ticket.issuedAt,
  ).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const formattedCheckedInTime = ticket.checkedInAt
    ? new Date(ticket.checkedInAt).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const isRedeemed = ticket.status === "CHECKED_IN";
  const isCancelled = ticket.status === "CANCELLED";
  const venueLabel = ticket.eventLocation?.trim() ?? "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1D1B18]/45 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative bg-white w-full max-w-md rounded-3xl border border-[#EAE5DE] shadow-2xl overflow-hidden my-8">
        {/* Top Eyebrow & Close */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-[#EAE5DE]">
          <span className="font-mono uppercase tracking-widest text-xs font-bold text-[#0038C4]">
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

        <div className="p-6 sm:p-7 space-y-5">
          {/* Title & Date */}
          <div className="text-center space-y-1.5">
            <h2
              id="ticket-modal-title"
              className="font-display-serif text-3xl text-[#1D1B18] tracking-tight leading-snug"
            >
              {ticket.eventTitle}
            </h2>
            <p className="text-xs font-mono text-[#747687]">
              {formattedEventDate}
            </p>
          </div>

          {/* Clickable Venue Address Linking Directly to Google Maps */}
          {venueLabel && (
            <div className="text-center">
              <a
                href={buildGoogleMapsUrl(venueLabel)}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in Google Maps"
                className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#0038C4] hover:underline transition-colors"
              >
                <MapPinIcon className="w-4 h-4 shrink-0" />
                <span>{venueLabel}</span>
                <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          )}

          {/* Status Alerts */}
          {isRedeemed && (
            <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs flex items-start gap-2.5">
              <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">
                  {justCheckedIn
                    ? "Gate Scan Confirmed — Welcome In"
                    : "Ticket Already Redeemed"}
                </p>
                {formattedCheckedInTime && (
                  <p className="mt-0.5 font-mono">
                    Checked in on {formattedCheckedInTime}
                  </p>
                )}
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-start gap-2.5">
              <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Ticket Cancelled</p>
                <p className="mt-0.5">
                  This ticket is no longer valid for gate admission.
                </p>
              </div>
            </div>
          )}

          {/* High-Contrast Scannable QR Code Container */}
          <div className="flex flex-col items-center">
            <div
              className={`relative bg-white p-4 rounded-2xl border-2 ${
                isRedeemed
                  ? "border-[#2563EB]"
                  : isCancelled
                    ? "border-[#EF4444] opacity-50"
                    : "border-[#EAE5DE]"
              } shadow-inner flex items-center justify-center`}
            >
              <QRCodeSVG
                value={ticket.ticketCode}
                size={212}
                bgColor="#FFFFFF"
                fgColor="#000000"
                level="M"
                includeMargin
              />
            </div>

            <p className="mt-2.5 text-xs text-[#444655] text-center">
              {ticket.status === "ACTIVE"
                ? "Present this QR code to the Event Guard at the entrance"
                : "Ticket status updates automatically upon gate scan"}
            </p>
          </div>

          {/* Ticket ID + Copy */}
          <div className="p-3.5 rounded-2xl bg-[#F9F2ED] border border-[#EAE5DE] flex items-center justify-between gap-3">
            <div>
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-[#747687]">
                Ticket ID
              </span>
              <span
                data-testid="ticket-code-display"
                className="mt-0.5 block text-base font-mono font-bold tracking-wider text-[#1D1B18]"
              >
                {ticket.ticketCode}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white text-[#1D1B18] border border-[#D5CEC4] hover:bg-[#F3EDE7] transition-colors"
            >
              {copied ? "Copied" : "Copy ID"}
            </button>
          </div>

          {/* Essential Details */}
          <div className="space-y-2.5 text-xs border-t border-[#EAE5DE] pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono uppercase tracking-wider text-[#747687]">
                Status
              </span>
              <TicketStatusBadge
                status={ticket.status}
                eventStatus={ticket.eventStatus}
              />
            </div>

            {ticket.attendeeEmail && (
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono uppercase tracking-wider text-[#747687]">
                  Attendee
                </span>
                <span className="font-mono font-medium text-[#1D1B18] truncate max-w-[230px]">
                  {ticket.attendeeEmail}
                </span>
              </div>
            )}
          </div>

          {/* 2-Step Inline Cancel Confirmation */}
          {confirmingCancel && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] space-y-2.5"
            >
              <p className="text-xs font-semibold text-[#B91C1C]">
                Are you sure you want to cancel this ticket?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="px-4 py-1.5 text-xs font-bold rounded-full bg-[#EF4444] hover:bg-[#B91C1C] text-white transition-colors disabled:opacity-50"
                >
                  {isCancelling ? "Cancelling..." : "Yes, Cancel Ticket"}
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setConfirmingCancel(false)}
                  className="px-4 py-1.5 text-xs font-semibold rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors"
                >
                  Keep Ticket
                </button>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-[#EAE5DE] flex flex-wrap items-center justify-between gap-3">
            {ticket.status === "ACTIVE" &&
            onCancelTicket &&
            !confirmingCancel ? (
              <button
                type="button"
                onClick={() => setConfirmingCancel(true)}
                className="px-4 py-2 text-xs font-semibold rounded-full border border-[#FECACA] text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
              >
                Cancel Ticket
              </button>
            ) : ticket.status === "ACTIVE" ? (
              <span className="inline-flex items-center gap-2 text-xs font-mono text-[#047857]">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span>Live Sync Active</span>
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white shadow-sm transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
