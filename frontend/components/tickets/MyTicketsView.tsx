"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import {
  cancelTicketByCode,
  getMyTickets,
  UnauthorizedTicketAccessError,
  type TicketResponse,
} from "@/lib/api/tickets";
import TicketCard from "@/components/tickets/TicketCard";
import EntryPassModal from "@/components/tickets/EntryPassModal";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CompassIcon,
  RefreshIcon,
  SearchIcon,
  TicketIcon,
} from "@/components/ui/Icons";

type FilterTab = "ALL" | "ACTIVE" | "CHECKED_IN" | "CANCELLED";

export default function MyTicketsView() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<FilterTab>("ALL");
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(
    null,
  );

  const refreshTickets = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await getMyTickets();
      setTickets(data);
    } catch (err: unknown) {
      if (err instanceof UnauthorizedTicketAccessError) {
        router.replace("/login");
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load your tickets.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function verifyAndLoad() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          router.replace("/login");
          return;
        }

        setUserEmail(user.email);
        setAuthChecked(true);

        const data = await getMyTickets();
        if (active) {
          setTickets(data);
        }
      } catch (err: unknown) {
        if (!active) return;
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load your tickets.",
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void verifyAndLoad();
    return () => {
      active = false;
    };
  }, [router]);

  const handleTicketUpdated = useCallback((updated: TicketResponse) => {
    setTickets((prev) =>
      prev.map((t) => (t.ticketCode === updated.ticketCode ? updated : t)),
    );
    setSelectedTicket((prev) =>
      prev && prev.ticketCode === updated.ticketCode ? updated : prev,
    );
  }, []);

  const handleCancelTicket = useCallback(
    async (ticketCode: string) => {
      setErrorMessage(null);
      try {
        const cancelled = await cancelTicketByCode(ticketCode);
        setTickets((prev) =>
          prev.map((t) =>
            t.ticketCode === cancelled.ticketCode ? cancelled : t,
          ),
        );
        setSelectedTicket((prev) =>
          prev && prev.ticketCode === cancelled.ticketCode ? cancelled : prev,
        );
        setSuccessMessage(`Ticket ${ticketCode} has been cancelled.`);
        window.setTimeout(() => setSuccessMessage(null), 4000);
      } catch (err: unknown) {
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to cancel ticket.",
        );
      }
    },
    [router],
  );

  const stats = useMemo(() => {
    const total = tickets.length;
    const active = tickets.filter((t) => t.status === "ACTIVE").length;
    const checkedIn = tickets.filter((t) => t.status === "CHECKED_IN").length;
    const cancelled = tickets.filter((t) => t.status === "CANCELLED").length;
    return { total, active, checkedIn, cancelled };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesTab = selectedTab === "ALL" || t.status === selectedTab;
      const matchesSearch =
        !query ||
        t.eventTitle.toLowerCase().includes(query) ||
        t.eventLocation.toLowerCase().includes(query) ||
        t.ticketCode.toLowerCase().includes(query);
      return matchesTab && matchesSearch;
    });
  }, [tickets, searchQuery, selectedTab]);

  if (!authChecked) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
          Verifying your session...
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
            {userEmail && (
              <span className="font-mono text-xs text-[#747687] truncate">
                {userEmail}
              </span>
            )}
          </div>
          <h1 className="font-display-serif text-4xl sm:text-5xl text-[#1D1B18] tracking-tight font-normal">
            Your Entry Passes
          </h1>
          <p className="text-sm sm:text-base text-[#444655]">
            Access your scannable QR entry passes, Ticket IDs, and direct venue
            directions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={refreshTickets}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            <span>{isLoading ? "Refreshing..." : "Refresh"}</span>
          </button>

          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            <CompassIcon className="w-3.5 h-3.5" />
            <span>Explore Events</span>
          </Link>
        </div>
      </header>

      {/* Notifications */}
      {successMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="font-mono text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircleIcon className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="font-mono text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Tactile KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#444655]">
            Total Tickets
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#1D1B18]">
            {stats.total}
          </div>
          <p className="mt-1 text-xs text-[#747687]">All issued passes</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#047857]">
            Active Passes
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#047857]">
            {stats.active}
          </div>
          <p className="mt-1 text-xs text-[#747687]">Ready for gate scan</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8]">
            Checked-In
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#1D4ED8]">
            {stats.checkedIn}
          </div>
          <p className="mt-1 text-xs text-[#747687]">Redeemed at entrance</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#B91C1C]">
            Cancelled
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#B91C1C]">
            {stats.cancelled}
          </div>
          <p className="mt-1 text-xs text-[#747687]">No longer valid</p>
        </article>
      </section>

      {/* Search & Filter Tabs */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#EAE5DE] shadow-sm">
        <div className="relative flex-1 lg:max-w-sm">
          <SearchIcon className="w-4 h-4 text-[#747687] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by event, venue, or Ticket ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:border-[#0038C4]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto p-1 rounded-full bg-[#F9F2ED] border border-[#EAE5DE]">
          {(
            [
              { id: "ALL", label: "All", count: stats.total },
              { id: "ACTIVE", label: "Active", count: stats.active },
              { id: "CHECKED_IN", label: "Checked-In", count: stats.checkedIn },
              { id: "CANCELLED", label: "Cancelled", count: stats.cancelled },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                selectedTab === tab.id
                  ? "bg-[#1D1B18] text-white shadow-sm"
                  : "text-[#444655] hover:text-[#1D1B18]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] ${
                  selectedTab === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-[#EAE5DE] text-[#444655]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      {isLoading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#EAE5DE] border-t-[#0038C4]" />
          <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#747687]">
            Loading your entry passes...
          </p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EAE5DE] p-12 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F3EDE7] text-[#0038C4] flex items-center justify-center mx-auto">
            <TicketIcon className="w-6 h-6" />
          </div>
          <h2 className="font-display-serif text-3xl text-[#1D1B18]">
            {tickets.length === 0
              ? "No Entry Passes Yet"
              : "No Tickets Match Your Filter"}
          </h2>
          <p className="text-sm text-[#444655] max-w-md mx-auto">
            {tickets.length === 0
              ? "When you RSVP to free events or acquire event tickets, your scannable QR entry passes will appear right here."
              : "Try clearing your search query or switching to the All tab."}
          </p>
          <div className="pt-2">
            {tickets.length === 0 ? (
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
              >
                <span>Explore Events</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTab("ALL");
                }}
                className="px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onSelectTicket={setSelectedTicket}
              onCancelTicket={handleCancelTicket}
            />
          ))}
        </div>
      )}

      {/* Scannable QR Ticket Modal */}
      {selectedTicket && (
        <EntryPassModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onTicketUpdated={handleTicketUpdated}
          onCancelTicket={handleCancelTicket}
        />
      )}
    </div>
  );
}
