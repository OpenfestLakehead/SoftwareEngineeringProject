"use client";

import { useState } from "react";
import Link from "next/link";
import { createRsvp } from "@/lib/api/rsvps";
import {
  issueTicketForEvent,
  UnauthorizedTicketAccessError,
} from "@/lib/api/tickets";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  TicketIcon,
} from "@/components/ui/Icons";

type RsvpButtonProps = {
  eventId: number;
  price?: number;
};

export default function RsvpButton({ eventId, price = 0 }: RsvpButtonProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [ticketCode, setTicketCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  const isFree = Number(price) === 0;

  async function handleReserveOrPurchase() {
    setLoading(true);
    setError("");
    setNeedsLogin(false);

    try {
      if (isFree) {
        await createRsvp(eventId);
      }

      const issuedTicket = await issueTicketForEvent(eventId);
      setTicketCode(issuedTicket.ticketCode);
      setSuccess(true);
    } catch (err) {
      if (err instanceof UnauthorizedTicketAccessError) {
        setNeedsLogin(true);
        setError("Please sign in to get your event ticket.");
      } else {
        const message =
          err instanceof Error ? err.message : "Something went wrong.";
        if (message.toLowerCase().includes("sign in")) {
          setNeedsLogin(true);
        }
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleReserveOrPurchase}
        disabled={loading || success}
        className={`w-full py-4 px-6 rounded-full font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-md ${
          success
            ? "bg-[#00704C] text-white cursor-default"
            : "bg-[#1D1B18] hover:bg-[#0038C4] text-white disabled:opacity-50"
        }`}
      >
        <span>
          {loading
            ? "Processing..."
            : success
              ? "Ticket Issued"
              : isFree
                ? "RSVP & Get Free Ticket"
                : `Get Ticket ($${Number(price).toFixed(2)} CAD)`}
        </span>
        {success ? (
          <CheckCircleIcon className="w-4 h-4" />
        ) : (
          <ArrowRightIcon className="w-4 h-4" />
        )}
      </button>

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-xs text-[#047857] space-y-2.5"
        >
          <div className="flex items-start gap-2 font-semibold">
            <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Your reservation and scannable QR pass are ready in My Tickets.
            </span>
          </div>
          {ticketCode && (
            <p className="font-mono text-[11px] font-bold text-[#1D1B18]">
              Ticket ID: {ticketCode}
            </p>
          )}
          <Link
            href="/my-tickets"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#047857] text-white font-semibold hover:bg-[#005539] transition-colors"
          >
            <TicketIcon className="w-3.5 h-3.5" />
            <span>View Ticket</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C] space-y-2"
        >
          <div className="flex items-start gap-2">
            <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          {needsLogin && (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-bold text-[#1D1B18] underline hover:text-[#0038C4]"
            >
              <span>Sign in to get your ticket</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
