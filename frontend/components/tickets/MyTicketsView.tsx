"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import { buildLoginHref } from "@/lib/helpers/navigation";
import { getEventByIdAction, type EventResponse } from "@/lib/api/events";
import {
  cancelTicketByCode,
  deleteTicketByCode,
  getMyTickets,
  UnauthorizedTicketAccessError,
  type TicketResponse,
} from "@/lib/api/tickets";
import PaginationBar from "@/components/ui/PaginationBar";
import TicketCard from "@/components/tickets/TicketCard";
import EntryPassModal from "@/components/tickets/EntryPassModal";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CompassIcon,
  SearchIcon,
  TicketIcon,
} from "@/components/ui/Icons";

type TicketTab = "ALL" | "ACTIVE" | "CHECKED_IN" | "CANCELLED";

export default function MyTicketsView() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [eventsById, setEventsById] = useState<Record<number, EventResponse>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TicketTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [selectedPass, setSelectedPass] = useState<TicketResponse | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          router.replace(buildLoginHref("/my-tickets"));
          return;
        }
        setUserEmail(user.email);
        setCheckingAuth(false);

        const loadedTickets = await getMyTickets();
        if (!active) return;
        setTickets(loadedTickets);

        const uniqueIds = Array.from(
          new Set(loadedTickets.map((t) => t.eventId)),
        );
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
        if (!active) return;
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your entry passes.",
        );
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

  const handleTicketUpdated = useCallback((updated: TicketResponse) => {
    setTickets((prev) =>
      prev.map((t) => (t.ticketCode === updated.ticketCode ? updated : t)),
    );
    setSelectedPass((prev) =>
      prev && prev.ticketCode === updated.ticketCode ? updated : prev,
    );
  }, []);

  const handleCancelTicket = useCallback(
    async (ticketCode: string) => {
      setError(null);
      try {
        const cancelled = await cancelTicketByCode(ticketCode);
        setTickets((prev) =>
          prev.map((t) =>
            t.ticketCode === cancelled.ticketCode ? cancelled : t,
          ),
        );
        setSelectedPass((prev) =>
          prev && prev.ticketCode === cancelled.ticketCode ? cancelled : prev,
        );
        setSuccessMessage(`Ticket ${ticketCode} has been cancelled.`);
        window.setTimeout(() => setSuccessMessage(null), 4000);
      } catch (err) {
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setError(
          err instanceof Error ? err.message : "Failed to cancel ticket.",
        );
      }
    },
    [router],
  );

  const handleDeleteTicket = useCallback(
    async (ticketCode: string) => {
      setError(null);
      try {
        await deleteTicketByCode(ticketCode);
        setTickets((prev) => prev.filter((t) => t.ticketCode !== ticketCode));
        setSelectedPass((prev) =>
          prev && prev.ticketCode === ticketCode ? null : prev,
        );
        setSuccessMessage(`Ticket ${ticketCode} has been deleted.`);
        window.setTimeout(() => setSuccessMessage(null), 4000);
      } catch (err) {
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setError(
          err instanceof Error ? err.message : "Failed to delete ticket.",
        );
      }
    },
    [router],
  );

  const counts = useMemo(
    () => ({
      ALL: tickets.length,
      ACTIVE: tickets.filter((t) => t.status === "ACTIVE").length,
      CHECKED_IN: tickets.filter((t) => t.status === "CHECKED_IN").length,
      CANCELLED: tickets.filter((t) => t.status === "CANCELLED").length,
    }),
    [tickets],
  );

  const filteredTickets = useMemo(() => {
    const byTab =
      activeTab === "ALL"
        ? tickets
        : tickets.filter((t) => t.status === activeTab);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byTab;

    return byTab.filter((t) => {
      const eventCity = eventsById[t.eventId]?.city?.toLowerCase() ?? "";
      return (
        t.eventTitle.toLowerCase().includes(q) ||
        t.ticketCode.toLowerCase().includes(q) ||
        (t.eventLocation ?? "").toLowerCase().includes(q) ||
        eventCity.includes(q)
      );
    });
  }, [tickets, activeTab, searchQuery, eventsById]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, safePage, pageSize]);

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

  const confirmedCount = counts.ACTIVE + counts.CHECKED_IN;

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
            Manage your confirmed passes, scannable QR codes, and one-tap venue
            directions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F9F2ED] border border-[#EAE5DE] text-[#1D1B18]">
            <TicketIcon className="w-4 h-4 text-[#0038C4]" />
            <span className="font-mono text-xs font-bold">
              {confirmedCount}{" "}
              {confirmedCount === 1 ? "Pass Confirmed" : "Passes Confirmed"}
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

      {successMessage && (
        <div
          role="status"
          className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm text-[#047857] flex items-center justify-between gap-3"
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

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-full bg-[#F9F2ED] border border-[#EAE5DE]">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "CHECKED_IN", label: "Checked-In" },
              { id: "CANCELLED", label: "Cancelled" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${
                  active
                    ? "bg-[#1D1B18] text-white shadow-sm"
                    : "text-[#444655] hover:text-[#1D1B18]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#EAE5DE] text-[#444655]"
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <SearchIcon className="w-4 h-4 text-[#747687] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search event, city, or Ticket ID..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-full border border-[#EAE5DE] bg-white text-[#1D1B18] placeholder:text-[#747687] focus:outline-none focus:border-[#0038C4]"
          />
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
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#EAE5DE] p-12 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#F3EDE7] text-[#0038C4] flex items-center justify-center mx-auto">
            <TicketIcon className="w-6 h-6" />
          </div>
          <h2 className="font-display-serif text-3xl text-[#1D1B18]">
            {tickets.length === 0
              ? "No Entry Passes Yet"
              : "No Passes in This Category"}
          </h2>
          <p className="text-sm text-[#444655] max-w-md mx-auto">
            {tickets.length === 0
              ? "You haven't reserved any gatherings yet. Explore published outdoor events to claim your first pass."
              : "Switch to the All tab to view all tickets on your account."}
          </p>
          <div className="pt-2">
            {tickets.length === 0 ? (
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
              >
                <span>Browse Events</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("ALL");
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="px-6 py-3 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
              >
                Show All Passes
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {paginatedTickets.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              event={eventsById[ticket.eventId]}
              onViewPass={() => setSelectedPass(ticket)}
              onCancelTicket={handleCancelTicket}
              onDeleteTicket={handleDeleteTicket}
            />
          ))}

          <PaginationBar
            currentPage={safePage}
            totalItems={filteredTickets.length}
            pageSize={pageSize}
            pageSizeOptions={[5, 10, 20]}
            itemLabel="tickets"
            onPageChange={(page) => {
              setCurrentPage(page);
              if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setCurrentPage(1);
            }}
          />
        </div>
      )}

      {selectedPass && (
        <EntryPassModal
          ticket={selectedPass}
          onClose={() => setSelectedPass(null)}
          onTicketUpdated={handleTicketUpdated}
        />
      )}
    </div>
  );
}
