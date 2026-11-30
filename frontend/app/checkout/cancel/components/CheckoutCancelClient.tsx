"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  cancelPendingOrder,
  CheckoutAuthError,
  getOrderById,
  type OrderStatusResponse,
} from "@/lib/api/checkout";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from "@/components/ui/Icons";

interface CheckoutCancelClientProps {
  orderId: number | null;
}

export default function CheckoutCancelClient({
  orderId,
}: CheckoutCancelClientProps) {
  const router = useRouter();
  const hasOrderId = orderId !== null && Number.isSafeInteger(orderId) && orderId > 0;
  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [loading, setLoading] = useState(hasOrderId);
  const [releasing, setReleasing] = useState(false);
  const [error, setError] = useState("");
  const [requiresAuth, setRequiresAuth] = useState(false);

  useEffect(() => {
    if (!hasOrderId || orderId === null) {
      return;
    }

    let active = true;
    getOrderById(orderId)
      .then((data) => {
        if (!active) return;
        setOrder(data);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof CheckoutAuthError) {
          setRequiresAuth(true);
          setError("Please sign in to inspect or release your checkout reservation.");
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load reservation status.",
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
  }, [hasOrderId, orderId]);

  async function handleReleaseReservation() {
    if (!order) return;
    setReleasing(true);
    setError("");

    try {
      const updated = await cancelPendingOrder(order.orderId);
      setOrder(updated);
      router.push(`/events/${updated.eventId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to release reservation.",
      );
      setReleasing(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-10 text-center shadow-sm space-y-4">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#EAE5DE] border-t-[#0038C4]" />
        <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
          Checking reservation status...
        </p>
      </div>
    );
  }

  if (order && order.status === "PAID") {
    return (
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#047857] flex items-center justify-center mx-auto">
          <CheckCircleIcon className="w-6 h-6" />
        </div>
        <h1 className="font-display-serif text-3xl text-[#1D1B18]">
          Payment Already Completed
        </h1>
        <p className="text-sm text-[#444655] leading-relaxed">
          Your order for <strong>{order.eventTitle}</strong> is already marked
          as paid and your tickets have been issued.
        </p>
        <Link
          href="/my-tickets"
          className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
        >
          <span>View in My Tickets</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg w-full rounded-3xl bg-white border border-[#EAE5DE] p-8 sm:p-10 text-center shadow-sm space-y-5">
      <div className="w-12 h-12 rounded-full bg-[#FFFBEB] text-[#B45309] flex items-center justify-center mx-auto border border-[#FDE68A]">
        <AlertCircleIcon className="w-6 h-6" />
      </div>

      <span className="inline-block px-3 py-1 rounded-full bg-[#F3EDE7] text-[#444655] font-mono text-[11px] font-bold uppercase tracking-wider">
        Checkout Cancelled
      </span>

      <h1 className="font-display-serif text-3xl sm:text-4xl text-[#1D1B18]">
        No Charge Was Made
      </h1>

      <p className="text-sm text-[#444655] leading-relaxed">
        {order
          ? order.status === "PENDING"
            ? `Your ${order.quantity} reserved spot(s) for ${order.eventTitle} are still briefly held until checkout expires, or you can release them immediately below.`
            : `Your reservation for ${order.eventTitle} is ${order.status.toLowerCase()} and spots are available again.`
          : "You exited Stripe Checkout before completing payment."}
      </p>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C]"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        {requiresAuth ? (
          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <span>Sign In</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        ) : order && order.status === "PENDING" ? (
          <button
            type="button"
            disabled={releasing}
            onClick={handleReleaseReservation}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>
              {releasing
                ? "Releasing Spots..."
                : "Release Reserved Spots & Return to Event"}
            </span>
          </button>
        ) : order ? (
          <Link
            href={`/events/${order.eventId}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Return to Event</span>
          </Link>
        ) : null}

        <Link
          href="/events"
          className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
        >
          Browse Events
        </Link>
      </div>
    </div>
  );
}
