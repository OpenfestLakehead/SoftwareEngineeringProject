"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/api";
import { createRsvp } from "@/lib/api/rsvps";
import {
  getMyTickets,
  issueTicketForEvent,
  UnauthorizedTicketAccessError,
} from "@/lib/api/tickets";
import { buildLoginHref } from "@/lib/helpers/navigation";
import { AUTH_CHANGED_EVENT } from "@/components/layout/Navbar";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from "@/components/ui/Icons";

type RsvpButtonProps = {
  eventId: number;
  creatorEmail?: string | null;
};

export default function RsvpButton({ eventId, creatorEmail }: RsvpButtonProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function syncState() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          setIsCreator(false);
          setSuccess(false);
          return;
        }

        const hosting =
          Boolean(creatorEmail) &&
          user.email.toLowerCase() === creatorEmail!.toLowerCase();
        setIsCreator(hosting);

        if (hosting) {
          return;
        }

        const tickets = await getMyTickets();
        if (!active) return;
        const hasPass = tickets.some(
          (t) =>
            t.eventId === eventId &&
            (t.status === "ACTIVE" || t.status === "CHECKED_IN"),
        );
        setSuccess(hasPass);
      } catch {
        // Ignore transient checks when browsing unauthenticated
      }
    }

    void syncState();
    const onAuthChange = () => {
      void syncState();
    };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChange);
    };
  }, [eventId, creatorEmail]);

  async function handleRsvp() {
    setLoading(true);
    setError("");

    try {
      await createRsvp(eventId);
      await issueTicketForEvent(eventId);
      setSuccess(true);
    } catch (err) {
      if (err instanceof UnauthorizedTicketAccessError) {
        setError("Please sign in to reserve a spot for this gathering.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (isCreator) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#EAE5DE] bg-[#F9F2ED] p-4 text-xs text-[#444655] space-y-2.5"
      >
        <p className="font-semibold text-[#1D1B18]">
          You are hosting this gathering.
        </p>
        <p>
          Event organizers cannot reserve attendee passes for their own events.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white font-semibold transition-colors"
        >
          <span>Manage in Dashboard</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  const needsSignIn = error.toLowerCase().includes("sign in");
  const loginHref = buildLoginHref(`/events/${eventId}`);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleRsvp}
        disabled={loading || success}
        className={`w-full py-4 px-6 rounded-full font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-md ${
          success
            ? "bg-[#00704C] text-white cursor-default"
            : "bg-[#1D1B18] hover:bg-[#0038C4] text-white disabled:opacity-50"
        }`}
      >
        <span>
          {loading
            ? "Reserving Pass..."
            : success
              ? "RSVP Confirmed"
              : "Reserve Free Pass"}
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
            <span>Your spot is reserved! Your entry pass is ready.</span>
          </div>
          <Link
            href="/my-tickets"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#047857] text-white font-semibold hover:bg-[#005539] transition-colors"
          >
            <span>View in My Tickets</span>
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
          {needsSignIn && (
            <Link
              href={loginHref}
              className="inline-flex items-center gap-1 font-bold text-[#1D1B18] underline hover:text-[#0038C4]"
            >
              <span>Sign in to reserve your pass</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
