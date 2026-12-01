"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getEventRsvps, type Reservation } from "@/lib/api/rsvps";
import type { TicketStatus } from "@/lib/api/tickets";
import { formatTicketRef } from "@/lib/helpers/events";
import { TicketStatusBadge } from "@/components/ui/StatusBadge";
import { RefreshIcon, SearchIcon, UsersIcon } from "@/components/ui/Icons";

interface EventAttendeesProps {
  eventId: number;
  capacity: number;
}

export default function EventAttendees({
  eventId,
  capacity,
}: EventAttendeesProps) {
  const [attendees, setAttendees] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const loadAttendees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEventRsvps(eventId);
      setAttendees(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load attendees.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleRefresh = () => {
      if (document.visibilityState === "visible") {
        void loadAttendees();
      }
    };
    window.addEventListener("focus", handleRefresh);
    document.addEventListener("visibilitychange", handleRefresh);
    return () => {
      window.removeEventListener("focus", handleRefresh);
      document.removeEventListener("visibilitychange", handleRefresh);
    };
  }, [isOpen, loadAttendees]);

  async function handleToggle() {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    await loadAttendees();
  }

  const filteredAttendees = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return attendees;
    return attendees.filter(
      (a) =>
        a.attendeeEmail.toLowerCase().includes(q) ||
        (a.ticketCode || formatTicketRef(a.rsvpId)).toLowerCase().includes(q),
    );
  }, [attendees, query]);

  const fillPercent =
    capacity > 0 ? Math.min(100, Math.round((attendees.length / capacity) * 100)) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleToggle}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-xs font-bold text-[#1D1B18] transition-colors"
        >
          <UsersIcon className="w-3.5 h-3.5 text-[#0038C4]" />
          <span>{isOpen ? "Hide Attendee Manifest" : "View Attendee Manifest"}</span>
        </button>

        {isOpen && !loading && !error && (
          <div className="flex items-center gap-2 font-mono text-xs text-[#444655]">
            <span className="font-bold text-[#1D1B18]">
              {attendees.length} / {capacity.toLocaleString()}
            </span>
            <span>registered ({fillPercent}%)</span>
          </div>
        )}
      </div>

      {isOpen && (
        <div className="rounded-2xl border border-[#EAE5DE] bg-[#FAF8F5] p-4 sm:p-5 space-y-4">
          {loading ? (
            <p className="font-mono text-xs text-[#747687]">
              Loading attendee manifest...
            </p>
          ) : error ? (
            <p className="text-xs font-medium text-[#B91C1C]">{error}</p>
          ) : (
            <>
              {/* Occupancy Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center font-mono text-[11px] text-[#444655]">
                  <span>REGISTERED OCCUPANCY</span>
                  <span className="font-bold text-[#1D1B18]">{fillPercent}%</span>
                </div>
                <div className="w-full h-2.5 bg-[#EAE5DE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00704C] rounded-full transition-all duration-500"
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
              </div>

              {attendees.length === 0 ? (
                <p className="text-xs text-[#747687] py-2">
                  No attendees registered yet.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <SearchIcon className="w-3.5 h-3.5 text-[#747687] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Filter by email or Ticket ID..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-full border border-[#EAE5DE] bg-white text-[#1D1B18] focus:outline-none focus:border-[#0038C4]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={loadAttendees}
                      title="Refresh manifest"
                      className="p-2 rounded-full border border-[#EAE5DE] bg-white text-[#444655] hover:text-[#1D1B18] transition-colors"
                    >
                      <RefreshIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-[#EAE5DE] bg-white">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF8F5] border-b border-[#EAE5DE]">
                          <th className="py-2.5 px-4 font-mono text-[10px] font-semibold text-[#444655] uppercase tracking-wider">
                            Ticket ID
                          </th>
                          <th className="py-2.5 px-4 font-mono text-[10px] font-semibold text-[#444655] uppercase tracking-wider">
                            Attendee Email
                          </th>
                          <th className="py-2.5 px-4 font-mono text-[10px] font-semibold text-[#444655] uppercase tracking-wider">
                            Status
                          </th>
                          <th className="py-2.5 px-4 font-mono text-[10px] font-semibold text-[#444655] uppercase tracking-wider text-right">
                            Registered
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE5DE] text-xs">
                        {filteredAttendees.map((attendee) => {
                          const ticketIdLabel =
                            attendee.ticketCode || formatTicketRef(attendee.rsvpId);
                          const ticketStatus =
                            (attendee.ticketStatus as TicketStatus) || "ACTIVE";

                          return (
                            <tr
                              key={attendee.rsvpId}
                              className="hover:bg-[#FAF8F5]/70 transition-colors"
                            >
                              <td className="py-3 px-4 font-mono font-bold text-[#1D1B18] whitespace-nowrap">
                                {ticketIdLabel}
                              </td>
                              <td className="py-3 px-4 text-[#1D1B18] break-all">
                                {attendee.attendeeEmail}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <TicketStatusBadge status={ticketStatus} />
                              </td>
                              <td className="py-3 px-4 font-mono text-[#444655] text-right whitespace-nowrap">
                                {new Date(
                                  attendee.createdAt,
                                ).toLocaleDateString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
