"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import { getEventByIdAction, type EventResponse } from "@/lib/api/events";
import { getMyRsvps, type Reservation } from "@/lib/api/rsvps";
import TicketCard from "@/components/tickets/TicketCard";
import EntryPassModal from "@/components/tickets/EntryPassModal";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CompassIcon,
  TicketIcon,
} from "@/components/ui/Icons";

type TicketTab = "all" | "active";

export default function MyTicketsView() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [eventsById, setEventsById] = useState<Record<number, EventResponse>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TicketTab>("all");
  const [selectedPass, setSelectedPass] = useState<Reservation | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          router.replace("/login");
          return;
        }
        setUserEmail(user.email);
        setCheckingAuth(false);

        const rsvps = await getMyRsvps();
        if (!active) return;
        setReservations(rsvps);

        const uniqueIds = Array.from(new Set(rsvps.map((r) => r.eventId)));
        const settled = await Promise.allSettled(
          uniqueIds.map((id) => getEventByIdAction(id)),
        );

        if (!active) return;
        const map: Record<number, EventResponse> = {};
        settled.forEach((result) => {
          if (result.status === "fulfilled") {
            map[result.value.id] = result.value;
          }
        });
        setEventsById(map);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your reservations.",
          );
        }
      } finally {
        if (active) {
          setCheckingAuth(false);
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [router]);

  if (checkingAuth || !userEmail) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
          {checkingAuth
            ? "Verifying your session..."
            : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#EAE5DE]">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#EDE7E2] text-[#444655] font-mono text-[11px] font-semibold tracking-wider uppercase">
              Passholder Console
            </span>
            <span className="font-mono text-xs text-[#747687] truncate">
              {userEmail}
            </span>
          </div>
          <h1 className="font-display-serif text-4xl sm:text-5xl text-[#1D1B18] tracking-tight font-normal">
            Your Entry Passes
          </h1>
          <p className="text-sm sm:text-base text-[#444655]">
            View your confirmed RSVPs, Ticket IDs, and one-tap venue directions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F9F2ED] border border-[#EAE5DE] text-[#1D1B18]">
            <TicketIcon className="w-4 h-4 text-[#0038C4]" />
            <span className="font-mono text-xs font-bold">
              {reservations.length}{" "}
              {reservations.length === 1 ? "Pass Confirmed" : "Passes Confirmed"}
            </span>
          </div>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <CompassIcon className="w-3.5 h-3.5" />
            <span>Explore Events</span>
          </Link>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#F9F2ED] border border-[#EAE5DE]">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "all"
                ? "bg-[#1D1B18] text-white shadow-sm"
                : "text-[#444655] hover:text-[#1D1B18]"
            }`}
          >
            <span>All</span>
            <span
              className={`px-2 py-0.5 rounded-full font-mono text-[10px] ${
                activeTab === "all"
                  ? "bg-white/20 text-white"
                  : "bg-[#EAE5DE] text-[#444655]"
              }`}
            >
              {reservations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("active")}
            className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "active"
                ? "bg-[#1D1B18] text-white shadow-sm"
                : "text-[#444655] hover:text-[#1D1B18]"
            }`}
          >
            <span>Active</span>
            <span
              className={`px-2 py-0.5 rounded-full font-mono text-[10px] ${
                activeTab === "active"
                  ? "bg-white/20 text-white"
                  : "bg-[#EAE5DE] text-[#444655]"
              }`}
            >
              {reservations.length}
            </span>
          </button>
        </div>

        <div className="font-mono text-[11px] text-[#747687] uppercase tracking-wider flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          <span>Synced with OpenFest Reservations</span>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#EAE5DE] border-t-[#0038C4]" />
          <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#747687]">
            Loading your entry passes...
          </p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#B91C1C] flex items-center gap-3"
        >
          <AlertCircleIcon className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : reservations.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EAE5DE] p-12 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F3EDE7] text-[#0038C4] flex items-center justify-center mx-auto">
            <TicketIcon className="w-6 h-6" />
          </div>
          <h2 className="font-display-serif text-3xl text-[#1D1B18]">
            No Entry Passes Yet
          </h2>
          <p className="text-sm text-[#444655] max-w-md mx-auto">
            You haven&apos;t reserved any gatherings yet. Explore published
            outdoor events to claim your first pass.
          </p>
          <div className="pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
            >
              <span>Browse Events</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {reservations.map((res) => (
            <TicketCard
              key={res.rsvpId}
              reservation={res}
              event={eventsById[res.eventId]}
              onViewPass={() => setSelectedPass(res)}
            />
          ))}
        </div>
      )}

      {selectedPass && (
        <EntryPassModal
          reservation={selectedPass}
          event={eventsById[selectedPass.eventId]}
          onClose={() => setSelectedPass(null)}
        />
      )}
    </div>
  );
}
