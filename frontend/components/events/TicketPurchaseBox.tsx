"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckoutAuthError,
  createCheckoutSession,
  type CheckoutSessionResponse,
} from "@/lib/api/checkout";
import type { EventResponse } from "@/lib/api/events";
import { centsToDollars, formatCents } from "@/lib/helpers/events";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  LockIcon,
  TicketIcon,
} from "@/components/ui/Icons";

interface TicketPurchaseBoxProps {
  event: EventResponse;
}

const MAX_TICKETS_PER_ORDER = 10;

export default function TicketPurchaseBox({ event }: TicketPurchaseBoxProps) {
  const isFree = Number(event.priceCents) === 0;
  const availableSpots = event.availableSpots ?? event.capacity;
  const maxSelectable = Math.max(
    1,
    Math.min(MAX_TICKETS_PER_ORDER, availableSpots),
  );

  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [freeConfirmation, setFreeConfirmation] =
    useState<CheckoutSessionResponse | null>(null);

  if (event.status !== "PUBLISHED") {
    return (
      <div className="rounded-2xl border border-[#EAE5DE] bg-[#F9F2ED] p-4 text-xs text-[#444655] leading-relaxed">
        Registrations are currently unavailable because this event status is{" "}
        <strong className="font-mono text-[#1D1B18]">{event.status}</strong>.
      </div>
    );
  }

  if (availableSpots <= 0) {
    return (
      <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-xs text-[#1D4ED8] leading-relaxed font-medium">
        This gathering is currently sold out. Check back later if reserved
        checkout spots are released.
      </div>
    );
  }

  if (!isFree && !event.organizerStripeReady) {
    return (
      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#B45309] leading-relaxed space-y-1">
        <p className="font-bold">Ticket Checkout Temporarily Unavailable</p>
        <p>
          The organizer has not yet completed Stripe payout onboarding for paid
          ticket sales.
        </p>
      </div>
    );
  }

  const effectiveQuantity = Math.min(quantity, maxSelectable);
  const subtotalCents = Number(event.priceCents) * effectiveQuantity;

  async function handleCheckout() {
    setLoading(true);
    setError("");
    setRequiresAuth(false);

    try {
      const requestedQuantity = isFree ? 1 : effectiveQuantity;
      const result = await createCheckoutSession({
        eventId: event.id,
        quantity: requestedQuantity,
      });

      if (result.free) {
        setFreeConfirmation(result);
        setLoading(false);
        return;
      }

      if (!result.checkoutUrl) {
        throw new Error("Stripe Checkout URL was not returned.");
      }

      window.location.assign(result.checkoutUrl);
    } catch (err) {
      if (err instanceof CheckoutAuthError) {
        setRequiresAuth(true);
        setError(
          isFree
            ? "Please sign in to reserve a spot for this gathering."
            : "Please sign in to purchase tickets.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to process your ticket request.",
        );
      }
      setLoading(false);
    }
  }

  if (freeConfirmation) {
    const firstCode = freeConfirmation.tickets?.[0]?.ticketCode;
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-xs text-[#047857] space-y-3"
      >
        <div className="flex items-start gap-2 font-semibold text-sm">
          <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Your spot is reserved! Your entry pass is ready.</span>
        </div>
        {firstCode && (
          <p className="font-mono text-xs text-[#005539]">
            Pass Reference: <strong>{firstCode}</strong>
          </p>
        )}
        <Link
          href="/my-tickets"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#047857] text-white font-semibold hover:bg-[#005539] transition-colors"
        >
          <span>View in My Tickets</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!isFree && (
        <div className="rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#747687] block">
                Quantity
              </span>
              <span className="text-xs font-semibold text-[#1D1B18]">
                Max {maxSelectable} per order
              </span>
            </div>

            <div className="inline-flex items-center gap-2 bg-white border border-[#EAE5DE] rounded-full px-2 py-1">
              <button
                type="button"
                aria-label="Decrease ticket quantity"
                disabled={loading || effectiveQuantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-7 h-7 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] font-mono text-sm font-bold disabled:opacity-40 transition-colors"
              >
                -
              </button>
              <span
                data-testid="ticket-quantity-value"
                className="w-8 text-center font-mono text-sm font-bold text-[#1D1B18]"
              >
                {effectiveQuantity}
              </span>
              <button
                type="button"
                aria-label="Increase ticket quantity"
                disabled={loading || effectiveQuantity >= maxSelectable}
                onClick={() =>
                  setQuantity((q) => Math.min(maxSelectable, q + 1))
                }
                className="w-7 h-7 rounded-full bg-[#F3EDE7] hover:bg-[#EAE5DE] text-[#1D1B18] font-mono text-sm font-bold disabled:opacity-40 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EAE5DE] flex items-center justify-between text-xs font-mono">
            <span className="text-[#444655]">
              {effectiveQuantity} × ${centsToDollars(event.priceCents)} CAD
            </span>
            <span className="font-bold text-sm text-[#1D1B18]">
              {formatCents(subtotalCents, "CAD")}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        className="w-full py-4 px-6 rounded-full font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-md bg-[#1D1B18] hover:bg-[#0038C4] text-white disabled:opacity-50"
      >
        {isFree ? (
          <TicketIcon className="w-4 h-4" />
        ) : (
          <LockIcon className="w-4 h-4" />
        )}
        <span>
          {loading
            ? isFree
              ? "Confirming Free Pass..."
              : "Redirecting to Stripe..."
            : isFree
              ? "Reserve Free Pass"
              : `Buy ${effectiveQuantity === 1 ? "Ticket" : `${effectiveQuantity} Tickets`}`}
        </span>
        <ArrowRightIcon className="w-4 h-4" />
      </button>

      {!isFree && (
        <p className="text-center font-mono text-[11px] text-[#747687]">
          Secure Stripe Checkout · Instant QR passes upon confirmation
        </p>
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
          {requiresAuth && (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-bold text-[#1D1B18] underline hover:text-[#0038C4]"
            >
              <span>Sign in to continue</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
