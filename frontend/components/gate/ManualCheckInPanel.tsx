"use client";

import { useMemo, useState } from "react";
import type { GateCheckInResponse } from "@/lib/api/gate";
import type { TicketResponse, TicketStatus } from "@/lib/api/tickets";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  SearchIcon,
  UserCheckIcon,
} from "@/components/ui/Icons";

interface ManualCheckInPanelProps {
  tickets: TicketResponse[];
  loading: boolean;
  onCheckIn: (ticketCode: string) => Promise<GateCheckInResponse>;
}

type StatusFilter = "ALL" | TicketStatus;

export default function ManualCheckInPanel({
  tickets,
  loading,
  onCheckIn,
}: ManualCheckInPanelProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [checkingCode, setCheckingCode] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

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
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((ticket) => {
      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;
      if (!matchesStatus) return false;

      if (!q) return true;
      const email = (ticket.attendeeEmail || "").toLowerCase();
      const emailUsername = email.split("@")[0] || "";
      const code = ticket.ticketCode.toLowerCase();

      return (
        email.includes(q) || emailUsername.includes(q) || code.includes(q)
      );
    });
  }, [tickets, searchQuery, statusFilter]);

  async function handleManualCheckIn(ticket: TicketResponse) {
    if (ticket.status !== "ACTIVE" || checkingCode) return;
    setCheckingCode(ticket.ticketCode);
    setBanner(null);

    try {
      const result = await onCheckIn(ticket.ticketCode);
      if (result.outcome === "CHECKED_IN") {
        setBanner({
          type: "success",
          text: `${ticket.attendeeEmail || ticket.ticketCode} (${ticket.ticketCode}) has been Checked-In.`,
        });
      } else if (result.outcome === "ALREADY_CHECKED_IN") {
        setBanner({
          type: "warning",
          text: result.message,
        });
      } else {
        setBanner({
          type: "error",
          text: result.message,
        });
      }
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Unable to check in attendee.",
      });
    } finally {
      setCheckingCode(null);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EAE5DE]">
        <div>
          <h2 className="text-xl font-bold text-[#1D1B18]">
            Manual Attendee Lookup &amp; Check-In
          </h2>
          <p className="text-xs text-[#444655] mt-1">
            Search attendees by email/name or Ticket ID to verify status and
            manually check them in.
          </p>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#F9F2ED] border border-[#EAE5DE]">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "CHECKED_IN", label: "Checked-In" },
              { id: "CANCELLED", label: "Cancelled" },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  active
                    ? "bg-[#1D1B18] text-white shadow-sm"
                    : "text-[#444655] hover:text-[#1D1B18]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] ${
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
      </div>

      {/* Confirmation / Warning Banner */}
      {banner && (
        <div
          role={banner.type === "success" ? "status" : "alert"}
          className={`rounded-2xl border p-4 text-xs flex items-center justify-between gap-3 ${
            banner.type === "success"
              ? "bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]"
              : banner.type === "warning"
                ? "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]"
                : "bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {banner.type === "success" ? (
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircleIcon className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="font-mono text-[11px] hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <SearchIcon className="w-4 h-4 text-[#747687] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by attendee name/email or Ticket ID (e.g. OF-XXXX-XXXX)..."
          className="w-full pl-11 pr-4 py-3 text-sm rounded-full border border-[#EAE5DE] bg-[#F9F2ED] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:border-[#0038C4]"
        />
      </div>

      {/* Attendee Records */}
      {loading ? (
        <div className="py-12 text-center">
          <div className="inline-block animate-spin rounded-full h-7 w-7 border-4 border-[#EAE5DE] border-t-[#0038C4]" />
          <p className="mt-3 font-mono text-xs uppercase tracking-wider text-[#747687]">
            Loading attendee manifest...
          </p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D5CEC4] bg-[#FAF8F5] py-12 px-4 text-center space-y-2">
          <p className="font-display-serif text-2xl text-[#1D1B18]">
            {tickets.length === 0
              ? "No Attendees Registered Yet"
              : "No Matching Attendees Found"}
          </p>
          <p className="text-xs text-[#747687]">
            {tickets.length === 0
              ? "Attendees will appear here as soon as passes are issued."
              : "Try clearing your search query or switching status tabs."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => {
            const isActive = ticket.status === "ACTIVE";
            const isCheckedIn = ticket.status === "CHECKED_IN";
            const isCancelled = ticket.status === "CANCELLED";
            const isBusy = checkingCode === ticket.ticketCode;

            const checkedInTimeLabel = ticket.checkedInAt
              ? new Date(ticket.checkedInAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : null;

            return (
              <div
                key={ticket.id}
                className="rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#1D1B18] bg-white px-2.5 py-1 rounded-full border border-[#EAE5DE]">
                      {ticket.ticketCode}
                    </span>
                    <TicketStatusBadge
                      status={ticket.status}
                      eventStatus={ticket.eventStatus}
                    />
                  </div>

                  <p className="text-sm font-semibold text-[#1D1B18] break-all">
                    {ticket.attendeeEmail || "Registered Attendee"}
                  </p>

                  {isCheckedIn && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8]">
                      <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Already checked in
                        {checkedInTimeLabel ? ` at ${checkedInTimeLabel}` : ""} —
                        check-in disabled.
                      </span>
                    </p>
                  )}

                  {isCancelled && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
                      <AlertCircleIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Ticket has been cancelled — admission denied and check-in
                        disabled.
                      </span>
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    disabled={!isActive || isBusy}
                    onClick={() => void handleManualCheckIn(ticket)}
                    className={`w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-colors ${
                      isActive
                        ? "bg-[#1D1B18] hover:bg-[#0038C4] text-white shadow-sm disabled:opacity-50"
                        : "bg-[#EAE5DE] text-[#747687] cursor-not-allowed"
                    }`}
                  >
                    <UserCheckIcon className="w-3.5 h-3.5" />
                    <span>
                      {isBusy
                        ? "Checking In..."
                        : isCheckedIn
                          ? "Checked-In"
                          : isCancelled
                            ? "Cancelled"
                            : "Check In"}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
