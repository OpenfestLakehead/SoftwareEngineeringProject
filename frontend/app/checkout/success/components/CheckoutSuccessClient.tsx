"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckoutAuthError,
  getOrderBySessionId,
  type OrderStatusResponse,
} from "@/lib/api/checkout";
import { formatCents } from "@/lib/helpers/events";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  RefreshIcon,
  TicketIcon,
} from "@/components/ui/Icons";

interface CheckoutSuccessClientProps {
  sessionId: string | null;
}

const MAX_POLL_ATTEMPTS = 15;
const POLL_INTERVAL_MS = 2000;

export default function CheckoutSuccessClient({
  sessionId,
}: CheckoutSuccessClientProps) {
  const hasSessionId = Boolean(sessionId && sessionId.trim().length > 0);
  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [loading, setLoading] = useState(hasSessionId);
  const [error, setError] = useState(
    hasSessionId ? "" : "Missing Stripe Checkout session identifier.",
  );
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [pollAttempt, setPollAttempt] = useState(0);

  const fetchOrder = useCallback(async (id: string) => {
    try {
      const data = await getOrderBySessionId(id);
      setOrder(data);
      setError("");
      setRequiresAuth(false);
    } catch (err) {
      if (err instanceof CheckoutAuthError) {
        setRequiresAuth(true);
        setError("Please sign in to verify your ticket order status.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify checkout status.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionId || !sessionId.trim()) {
      return;
    }

    let active = true;
    const cleanId = sessionId.trim();

    getOrderBySessionId(cleanId)
      .then((data) => {
        if (!active) return;
        setOrder(data);
        setError("");
        setRequiresAuth(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof CheckoutAuthError) {
          setRequiresAuth(true);
          setError("Please sign in to verify your ticket order status.");
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to verify checkout status.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (
      !sessionId ||
      !sessionId.trim() ||
      !order ||
      order.status !== "PENDING" ||
      pollAttempt >= MAX_POLL_ATTEMPTS
    ) {
      return;
    }

    const cleanId = sessionId.trim();
    const timer = window.setTimeout(() => {
      setPollAttempt((count) => count + 1);
      void fetchOrder(cleanId);
    }, POLL_INTERVAL_MS);

    return () => window.clearTimeout(timer);
  }, [sessionId, order, pollAttempt, fetchOrder]);

  if (loading) {
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-10 text-center shadow-sm space-y-4">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
        <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
          Verifying payment with OpenFest...
        </p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto">
          <AlertCircleIcon className="w-6 h-6" />
        </div>
        <h1 className="font-display-serif text-3xl text-[#1D1B18]">
          Unable to Verify Checkout
        </h1>
        <p role="alert" className="text-sm text-[#444655]">
          {error || "Checkout order could not be loaded."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {requiresAuth ? (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
            >
              <span>Sign In</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          ) : (
            hasSessionId && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void fetchOrder(sessionId!.trim());
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>Retry Verification</span>
              </button>
            )
          )}
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <span>Explore Events</span>
          </Link>
        </div>
      </div>
    );
  }

  if (order.status === "PENDING") {
    const timedOut = pollAttempt >= MAX_POLL_ATTEMPTS;
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 text-center shadow-sm space-y-5">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
        <span className="inline-block px-3 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-mono text-[11px] font-bold uppercase tracking-wider">
          Awaiting Webhook Confirmation
        </span>
        <h1 className="font-display-serif text-3xl text-[#1D1B18]">
          Confirming Your Payment
        </h1>
        <p className="text-sm text-[#444655] leading-relaxed">
          {timedOut
            ? "Stripe is still finalizing your payment confirmation. Click refresh below or check My Entry Passes shortly."
            : `We're confirming your ${order.quantity} ticket(s) for ${order.eventTitle}. Your QR passes will appear here automatically.`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setPollAttempt(0);
              void fetchOrder(sessionId!.trim());
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            <span>Refresh Status</span>
          </button>
          <Link
            href="/my-tickets"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <span>Go to My Tickets</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  if (order.status === "EXPIRED" || order.status === "CANCELLED") {
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#FFFBEB] text-[#B45309] flex items-center justify-center mx-auto">
          <AlertCircleIcon className="w-6 h-6" />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] font-mono text-[11px] font-bold uppercase tracking-wider">
          Order {order.status}
        </span>
        <h1 className="font-display-serif text-3xl text-[#1D1B18]">
          Checkout Session Not Completed
        </h1>
        <p className="text-sm text-[#444655] leading-relaxed">
          This reservation for <strong>{order.eventTitle}</strong> is{" "}
          {order.status.toLowerCase()}, and no charge was finalized. Reserved
          spots have been released.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={`/events/${order.eventId}`}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <span>Return to Event</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 shadow-xl space-y-6">
      <div className="text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto border border-[#A7F3D0]">
          <CheckCircleIcon className="w-7 h-7" />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] font-mono text-[11px] font-bold uppercase tracking-wider">
          Payment Confirmed
        </span>
        <h1 className="font-display-serif text-4xl text-[#1D1B18]">
          You&apos;re Going to {order.eventTitle}
        </h1>
        <p className="text-sm text-[#444655]">
          {order.eventLocation} · Order #{order.orderId}
        </p>
      </div>

      <div className="rounded-2xl bg-[#F9F2ED] border border-[#EAE5DE] p-5 space-y-3 text-xs font-mono">
        <div className="flex items-center justify-between">
          <span className="text-[#747687] uppercase">Tickets Issued</span>
          <span className="font-bold text-[#1D1B18]">
            {order.quantity} × {formatCents(order.unitPriceCents, order.currency)}
          </span>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-[#EAE5DE]">
          <span className="text-[#747687] uppercase">Total Paid</span>
          <span className="text-base font-extrabold text-[#1D1B18]">
            {formatCents(order.totalAmountCents, order.currency)}
          </span>
        </div>
      </div>

      {order.tickets.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-[#747687]">
            Your Entry Pass Codes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {order.tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between px-4 py-3 rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] font-mono text-xs"
              >
                <span className="inline-flex items-center gap-2 font-bold text-[#1D1B18]">
                  <TicketIcon className="w-4 h-4 text-[#0038C4]" />
                  <span>{ticket.ticketCode}</span>
                </span>
                <span className="text-[10px] uppercase text-[#047857] font-bold">
                  {ticket.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href="/my-tickets"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors shadow-sm"
        >
          <TicketIcon className="w-4 h-4" />
          <span>View QR Passes in My Tickets</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
        <Link
          href={`/events/${order.eventId}`}
          className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
        >
          Back to Event
        </Link>
      </div>
    </div>
  );
}
