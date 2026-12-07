"use client";

import { useState } from "react";
import Link from "next/link";
import { createCheckout } from "@/lib/api/checkout";
import { UnauthorizedTicketAccessError } from "@/lib/api/tickets";
import { buildLoginHref } from "@/lib/helpers/navigation";
import {
  AlertCircleIcon,
  ArrowRightIcon,
} from "@/components/ui/Icons";

type PurchaseTicketButtonProps = {
  eventId: number;
};

export default function PurchaseTicketButton({
  eventId,
}: PurchaseTicketButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function handlePurchase() {
    setLoading(true);
    setError("");
    setNeedsSignIn(false);

    try {
      const checkout = await createCheckout(eventId);

      window.location.assign(checkout.checkoutUrl);

    } catch (err) {
      if (err instanceof UnauthorizedTicketAccessError) {
        setNeedsSignIn(true);
        setError("Please sign in to purchase a ticket.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to start payment."
        );
      }

      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handlePurchase}
        disabled={loading}
        className="w-full py-4 px-6 rounded-full font-semibold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-md bg-[#1D1B18] hover:bg-[#0038C4] text-white disabled:opacity-50"
      >
        <span>
          {loading
            ? "Redirecting to Checkout..."
            : "Purchase Ticket"}
        </span>

        <ArrowRightIcon className="w-4 h-4" />
      </button>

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
              href={buildLoginHref(`/events/${eventId}`)}
              className="font-bold underline"
            >
              Sign in to purchase your ticket
            </Link>
          )}
        </div>
      )}
    </div>
  );
}