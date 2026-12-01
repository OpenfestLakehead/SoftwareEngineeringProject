"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import { buildLoginHref } from "@/lib/helpers/navigation";
import type { EventResponse } from "@/lib/api/events";
import { formatEventStartTime } from "@/lib/helpers/events";
import { UnauthorizedTicketAccessError, type TicketResponse } from "@/lib/api/tickets";
import {
  checkInTicket,
  getEventTicketsForGate,
  getGateAccessibleEvents,
  type GateCheckInResponse,
} from "@/lib/api/gate";
import QrScannerPanel from "@/components/gate/QrScannerPanel";
import ManualCheckInPanel from "@/components/gate/ManualCheckInPanel";
import EventGuardsModal from "@/components/gate/EventGuardsModal";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  RefreshIcon,
  ShieldCheckIcon,
  UserCheckIcon,
} from "@/components/ui/Icons";

type GateTab = "scanner" | "manual";

export default function GateCheckInConsole() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedEventIdParam = searchParams.get("eventId");

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<GateTab>("scanner");
  const [guardsModalOpen, setGuardsModalOpen] = useState(false);

  const loadTicketsForEvent = useCallback(
    async (eventId: number) => {
      setLoadingTickets(true);
      setError(null);
      try {
        const list = await getEventTicketsForGate(eventId);
        setTickets(list);
      } catch (err) {
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load attendees for this event.",
        );
      } finally {
        setLoadingTickets(false);
      }
    },
    [router],
  );

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          const nextTarget = requestedEventIdParam
            ? `/dashboard/gate?eventId=${requestedEventIdParam}`
            : "/dashboard/gate";
          router.replace(buildLoginHref(nextTarget));
          return;
        }

        setUserEmail(user.email);
        setCheckingAuth(false);

        const accessible = await getGateAccessibleEvents();
        if (!active) return;
        setEvents(accessible);

        if (accessible.length > 0) {
          const parsedParam = requestedEventIdParam
            ? Number.parseInt(requestedEventIdParam, 10)
            : Number.NaN;
          const matched = !Number.isNaN(parsedParam)
            ? accessible.find((e) => e.id === parsedParam)
            : undefined;
          const initialEvent = matched || accessible[0];
          setSelectedEventId(initialEvent.id);

          setLoadingTickets(true);
          const list = await getEventTicketsForGate(initialEvent.id);
          if (active) {
            setTickets(list);
          }
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof UnauthorizedTicketAccessError) {
          router.replace("/login");
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load gate check-in workspace.",
        );
      } finally {
        if (active) {
          setCheckingAuth(false);
          setLoadingTickets(false);
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [router, requestedEventIdParam]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const isCreatorOfSelected = Boolean(
    selectedEvent &&
      userEmail &&
      selectedEvent.creatorEmail?.toLowerCase() === userEmail.toLowerCase(),
  );

  const gateStats = useMemo(() => {
    const validTickets = tickets.filter((t) => t.status !== "CANCELLED");
    const checkedIn = validTickets.filter((t) => t.status === "CHECKED_IN");
    const rate =
      validTickets.length > 0
        ? Math.round((checkedIn.length / validTickets.length) * 100)
        : 0;
    return {
      totalValid: validTickets.length,
      checkedInCount: checkedIn.length,
      rate,
    };
  }, [tickets]);

  const handleEventChange = async (nextEventId: number) => {
    setSelectedEventId(nextEventId);
    router.replace(`/dashboard/gate?eventId=${nextEventId}`, { scroll: false });
    await loadTicketsForEvent(nextEventId);
  };

  const handleCheckIn = useCallback(
    async (ticketCode: string): Promise<GateCheckInResponse> => {
      if (!selectedEventId) {
        throw new Error("Please select an event first.");
      }
      const response = await checkInTicket(selectedEventId, ticketCode);
      const updatedTicket = response.ticket;
      if (updatedTicket) {
        setTickets((prev) => {
          const exists = prev.some((t) => t.id === updatedTicket.id);
          if (exists) {
            return prev.map((t) =>
              t.id === updatedTicket.id ? updatedTicket : t,
            );
          }
          return [updatedTicket, ...prev];
        });
      }
      return response;
    },
    [selectedEventId],
  );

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
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#444655] hover:text-[#1D1B18] transition-colors group"
        >
          <ArrowLeftIcon className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to Dashboard</span>
        </Link>

        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#EAE5DE]">
          <div className="space-y-1.5">
            <h1 className="font-display-serif text-4xl sm:text-5xl text-[#1D1B18] font-normal leading-tight">
              Gate Entry Check-In
            </h1>
            <p className="text-sm text-[#444655]">
              Scan attendee QR passes or perform manual ticket lookup.
            </p>
          </div>

          {selectedEvent && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loadingTickets}
                onClick={() => void loadTicketsForEvent(selectedEvent.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <RefreshIcon className="w-3.5 h-3.5" />
                <span>{loadingTickets ? "Syncing..." : "Sync List"}</span>
              </button>

              {isCreatorOfSelected && (
                <button
                  type="button"
                  onClick={() => setGuardsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5] text-xs font-bold transition-colors"
                >
                  <ShieldCheckIcon className="w-3.5 h-3.5" />
                  <span>Manage Guards</span>
                </button>
              )}
            </div>
          )}
        </header>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C] flex items-center gap-2.5"
        >
          <AlertCircleIcon className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {events.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-[#D5CEC4] p-12 text-center space-y-4">
          <h2 className="font-display-serif text-3xl text-[#1D1B18]">
            No Gate Events Assigned
          </h2>
          <p className="text-sm text-[#444655] max-w-md mx-auto">
            Create an event or ask an event organizer to assign your email (
            <span className="font-mono">{userEmail}</span>) as an Event Guard.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center px-6 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
          >
            Return to Dashboard
          </Link>
        </div>
      ) : (
        <>
          {/* Event Selector + Live Counter + Mode Tabs */}
          <div className="bg-white rounded-3xl border border-[#EAE5DE] p-5 sm:p-6 shadow-sm space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-6 space-y-1.5">
                <label
                  htmlFor="gate-event-selector"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#444655]"
                >
                  Active Gate Event
                </label>
                <select
                  id="gate-event-selector"
                  value={selectedEventId ?? ""}
                  onChange={(e) => {
                    const id = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(id)) {
                      void handleEventChange(id);
                    }
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#EAE5DE] bg-[#F9F2ED] text-sm font-semibold text-[#1D1B18] focus:bg-white focus:outline-none focus:border-[#0038C4]"
                >
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title} — {evt.city || evt.location} ({evt.status})
                    </option>
                  ))}
                </select>
                {selectedEvent && (
                  <p className="font-mono text-[11px] text-[#747687]">
                    Starts {formatEventStartTime(selectedEvent.startTime)}
                  </p>
                )}
              </div>

              <div className="lg:col-span-6 bg-[#FAF8F5] rounded-2xl border border-[#EAE5DE] p-4 space-y-2">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-[#444655] uppercase tracking-wider">
                    Gate Attendance
                  </span>
                  <span className="font-bold text-[#1D1B18]">
                    {gateStats.checkedInCount} / {gateStats.totalValid} Checked-In
                    ({gateStats.rate}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EAE5DE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00704C] rounded-full transition-all duration-500"
                    style={{ width: `${gateStats.rate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="pt-4 border-t border-[#EAE5DE] flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex p-1.5 rounded-full bg-[#F9F2ED] border border-[#EAE5DE]">
                <button
                  type="button"
                  onClick={() => setActiveTab("scanner")}
                  className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition-all ${
                    activeTab === "scanner"
                      ? "bg-[#1D1B18] text-white shadow-sm"
                      : "text-[#444655] hover:text-[#1D1B18]"
                  }`}
                >
                  <CameraIcon className="w-3.5 h-3.5" />
                  <span>QR Gate Scanner</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("manual")}
                  className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition-all ${
                    activeTab === "manual"
                      ? "bg-[#1D1B18] text-white shadow-sm"
                      : "text-[#444655] hover:text-[#1D1B18]"
                  }`}
                >
                  <UserCheckIcon className="w-3.5 h-3.5" />
                  <span>Manual Check-In</span>
                </button>
              </div>

              {selectedEvent && (
                <span className="font-mono text-[11px] text-[#747687]">
                  {isCreatorOfSelected
                    ? "Access: Event Creator"
                    : "Access: Assigned Event Guard"}
                </span>
              )}
            </div>
          </div>

          {/* Active Mode View */}
          {selectedEventId !== null && (
            <>
              {activeTab === "scanner" ? (
                <QrScannerPanel
                  eventId={selectedEventId}
                  onCheckIn={handleCheckIn}
                  onSwitchToManual={() => setActiveTab("manual")}
                />
              ) : (
                <ManualCheckInPanel
                  tickets={tickets}
                  loading={loadingTickets}
                  onCheckIn={handleCheckIn}
                />
              )}
            </>
          )}
        </>
      )}

      {guardsModalOpen && selectedEvent && (
        <EventGuardsModal
          eventId={selectedEvent.id}
          eventTitle={selectedEvent.title}
          onClose={() => setGuardsModalOpen(false)}
        />
      )}
    </div>
  );
}
