"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/api";
import {
  deleteEventAction,
  getCreatorEventsAction,
  updateEventAction,
  updateEventStatusAction,
  type EventResponse,
  type EventStatus,
  type UpdateEventPayload,
} from "@/lib/api/events";
import {
  EVENT_SORT_OPTIONS,
  buildGoogleMapsUrl,
  combineDateAndTime,
  formatAgeRestriction,
  formatEventPrice,
  formatEventStartTime,
  sortEventsList,
  toDateTimeInputs,
  type EventSortOption,
} from "@/lib/helpers/events";
import { buildLoginHref } from "@/lib/helpers/navigation";
import { getGateAccessibleEvents } from "@/lib/api/gate";
import { EventStatusBadge } from "@/components/ui/StatusBadge";
import PaginationBar from "@/components/ui/PaginationBar";
import EventAttendees from "@/components/dashboard/EventAttendees";
import EditEventModal from "@/components/dashboard/EditEventModal";
import EventGuardsModal from "@/components/gate/EventGuardsModal";
import CreatorPayoutForm from "@/components/dashboard/CreatorPayoutForm";
import {
  AlertCircleIcon,
  ArrowUpRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  EditIcon,
  MapPinIcon,
  PlusIcon,
  QrCodeIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TicketIcon,
  TrashIcon,
} from "@/components/ui/Icons";

export default function CreatorDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<
    string | null
  >(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<EventSortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [editingEvent, setEditingEvent] = useState<EventResponse | null>(null);
  const [editStartDate, setEditStartDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [guardsEvent, setGuardsEvent] = useState<EventResponse | null>(null);
  const [assignedGateEvents, setAssignedGateEvents] = useState<EventResponse[]>(
    [],
  );
  const [editFormData, setEditFormData] = useState<UpdateEventPayload>({
    title: "",
    description: "",
    location: "",
    capacity: 100,
    ageRestriction: "ALL_AGES",
    price: 0,
    status: "DRAFT",
    startTime: null,
    imageUrl: null,
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null);

  const fetchEvents = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [owned, accessible] = await Promise.all([
        getCreatorEventsAction(),
        getGateAccessibleEvents().catch(() => [] as EventResponse[]),
      ]);
      setEvents(owned);
      const ownedIds = new Set(owned.map((e) => e.id));
      setAssignedGateEvents(accessible.filter((e) => !ownedIds.has(e.id)));
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load events.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function verifyAndLoad() {
      try {
        const user = await getCurrentUser();
        if (!active) return;

        if (!user) {
          router.replace(buildLoginHref("/dashboard"));
          return;
        }
        setCurrentUser(user.email);
        setCheckingAuth(false);

        const [owned, accessible] = await Promise.all([
          getCreatorEventsAction(),
          getGateAccessibleEvents().catch(() => [] as EventResponse[]),
        ]);
        if (active) {
          setEvents(owned);
          const ownedIds = new Set(owned.map((e) => e.id));
          setAssignedGateEvents(accessible.filter((e) => !ownedIds.has(e.id)));
        }
      } catch (err: unknown) {
        if (!active) return;
        if (!currentUser) {
          router.replace(buildLoginHref("/dashboard"));
        } else {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load events.",
          );
        }
      } finally {
        if (active) {
          setCheckingAuth(false);
          setIsLoading(false);
        }
      }
    }

    void verifyAndLoad();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const showNotification = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => {
      setActionSuccessMessage(null);
    }, 4000);
  };

  const handleStatusChange = async (
    event: EventResponse,
    targetStatus: EventStatus,
  ) => {
    setStatusUpdatingId(event.id);
    try {
      const updated = await updateEventStatusAction(event.id, targetStatus);
      setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      showNotification(
        `Event "${updated.title}" status updated to ${updated.status}.`,
      );
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to change status.",
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleOpenEdit = (event: EventResponse) => {
    const parts = toDateTimeInputs(event.startTime);
    setEditStartDate(parts.date);
    setEditStartTime(parts.time);
    setEditingEvent(event);
    setEditFormData({
      title: event.title,
      description: event.description || "",
      location: event.location,
      capacity: event.capacity,
      ageRestriction: event.ageRestriction,
      price: event.price,
      status: event.status,
      startTime: event.startTime,
      imageUrl: event.imageUrl ?? "",
    });
    setEditErrors({});
  };

  const handleDeleteEvent = async (event: EventResponse) => {
    setDeletingId(event.id);
    setErrorMessage(null);
    try {
      await deleteEventAction(event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      setAssignedGateEvents((prev) => prev.filter((e) => e.id !== event.id));
      setConfirmDeleteId(null);
      showNotification(`Event "${event.title}" has been permanently deleted.`);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete event.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const validateEdit = (): boolean => {
    const errors: Record<string, string> = {};
    if (!editFormData.title.trim()) {
      errors.title = "Event title is required.";
    } else if (editFormData.title.length > 150) {
      errors.title = "Title cannot exceed 150 characters.";
    }
    if (!editFormData.location.trim()) {
      errors.location = "Location is required.";
    }
    if (!editFormData.capacity || editFormData.capacity < 1) {
      errors.capacity = "Capacity must be at least 1 attendee.";
    }
    if (editFormData.price === undefined || editFormData.price < 0) {
      errors.price = "Price must be 0.00 or higher.";
    }
    const hasDate = editStartDate.trim().length > 0;
    const hasTime = editStartTime.trim().length > 0;
    if ((hasDate && !hasTime) || (!hasDate && hasTime)) {
      errors.startTime = "Please enter both a start date and start time.";
    }
    setEditErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveEdit = async () => {
    if (!editingEvent || !validateEdit()) return;
    setIsUpdating(true);
    const nextStartTime =
      editStartDate.trim() && editStartTime.trim()
        ? combineDateAndTime(editStartDate, editStartTime)
        : null;
    try {
      const updated = await updateEventAction(editingEvent.id, {
        ...editFormData,
        title: editFormData.title.trim(),
        description: editFormData.description
          ? editFormData.description.trim()
          : null,
        location: editFormData.location.trim(),
        capacity: Number(editFormData.capacity),
        price: Number(editFormData.price),
        startTime: nextStartTime,
      });
      setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setEditingEvent(null);
      showNotification(`Event "${updated.title}" updated successfully.`);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update event.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const stats = useMemo(() => {
    const total = events.length;
    const published = events.filter((e) => e.status === "PUBLISHED").length;
    const drafts = events.filter((e) => e.status === "DRAFT").length;
    const closed = events.filter((e) => e.status === "CLOSED").length;
    return { total, published, drafts, closed };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const filtered = events.filter((e) => {
      const matchesSearch =
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        selectedStatus === "ALL" || e.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
    return sortEventsList(filtered, sortBy);
  }, [events, searchQuery, selectedStatus, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, safePage, pageSize]);

  if (checkingAuth || !currentUser) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="font-mono text-xs uppercase tracking-wider text-[#747687]">
          {checkingAuth
            ? "Verifying your session..."
            : "Redirecting to login..."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#EAE5DE]">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-bold text-[#0038C4] uppercase tracking-widest">
            Creator Console
          </div>
          <h1 className="font-display-serif text-4xl sm:text-5xl text-[#1D1B18] font-normal leading-tight">
            Creator Dashboard
          </h1>
          <p className="text-sm text-[#444655]">
            Manage your outdoor gatherings, inspect attendee manifests, edit
            details, and control sign-ups in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/my-tickets"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors"
          >
            <TicketIcon className="w-3.5 h-3.5" />
            <span>My Entry Passes</span>
          </Link>

          <button
            type="button"
            onClick={fetchEvents}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors disabled:opacity-50"
          >
            <RefreshIcon className="w-3.5 h-3.5" />
            <span>{isLoading ? "Refreshing..." : "Refresh"}</span>
          </button>

          <Link
            href="/events/create"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white shadow-sm transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Create New Event</span>
          </Link>
        </div>
      </header>
      <CreatorPayoutForm />

      {/* Alerts */}
      {actionSuccessMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccessMessage(null)}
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

      {/* 4 Tactile KPI Cards */}
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-2 lg:grid-cols-4 gap-5"
      >
        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#444655]">
            Total Events
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#1D1B18]">
            {stats.total}
          </div>
          <p className="mt-1 text-xs text-[#747687]">All created listings</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#047857]">
            Published &amp; Active
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#047857]">
            {stats.published}
          </div>
          <p className="mt-1 text-xs text-[#747687]">Live for registration</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#B45309]">
            Drafts
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#B45309]">
            {stats.drafts}
          </div>
          <p className="mt-1 text-xs text-[#747687]">Unpublished listings</p>
        </article>

        <article className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#B91C1C]">
            Closed
          </span>
          <div className="mt-3 font-mono text-3xl font-bold text-[#B91C1C]">
            {stats.closed}
          </div>
          <p className="mt-1 text-xs text-[#747687]">Sign-ups disabled</p>
        </article>
      </section>

      {/* Search, Sort & Status Filters */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center bg-white p-4 rounded-2xl border border-[#EAE5DE] shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative w-full sm:w-72">
            <SearchIcon className="w-4 h-4 text-[#747687] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search events by title or location..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:outline-none focus:border-[#0038C4]"
            />
          </div>

          <select
            aria-label="Sort creator events"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as EventSortOption);
              setCurrentPage(1);
            }}
            className="px-4 py-2 text-xs font-mono font-semibold rounded-full border border-[#EAE5DE] bg-[#FAF8F5] text-[#1D1B18] focus:bg-white focus:outline-none focus:border-[#0038C4]"
          >
            {EVENT_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto">
          {(
            [
              { value: "ALL", label: "All Statuses" },
              { value: "PUBLISHED", label: "Published" },
              { value: "DRAFT", label: "Drafts" },
              { value: "CLOSED", label: "Closed" },
              { value: "SOLD_OUT", label: "Sold Out" },
            ] as const
          ).map((st) => (
            <button
              key={st.value}
              type="button"
              onClick={() => {
                setSelectedStatus(st.value);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 text-xs font-mono font-semibold rounded-full transition-colors whitespace-nowrap ${
                selectedStatus === st.value
                  ? "bg-[#1D1B18] text-white"
                  : "bg-[#F3EDE7] text-[#444655] hover:bg-[#EAE5DE]"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      {isLoading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#EAE5DE] border-t-[#0038C4]" />
          <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#747687]">
            Loading your gatherings...
          </p>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="text-center py-16 px-6 bg-white rounded-3xl border border-dashed border-[#D5CEC4]">
          <div className="mx-auto w-12 h-12 rounded-full bg-[#F3EDE7] text-[#0038C4] flex items-center justify-center">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <h2 className="mt-4 font-display-serif text-3xl text-[#1D1B18]">
            {events.length === 0
              ? "No gatherings created yet"
              : "No matching gatherings found"}
          </h2>
          <p className="mt-2 text-sm text-[#444655] max-w-md mx-auto">
            {events.length === 0
              ? "Create your first outdoor event to manage capacity, accept reservations, and track attendees."
              : "Try adjusting your search keywords or status filter."}
          </p>
          {events.length === 0 && (
            <div className="mt-6">
              <Link
                href="/events/create"
                className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white transition-colors"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Create Your First Event</span>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {paginatedEvents.map((evt) => (
            <article
              key={evt.id}
              className="bg-white rounded-3xl border border-[#EAE5DE] p-6 sm:p-8 shadow-sm space-y-6"
            >
              {/* Card Header + Quick Actions */}
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-6 border-b border-[#EAE5DE]">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <EventStatusBadge status={evt.status} />
                    <span className="px-2.5 py-1 rounded-full bg-[#F3EDE7] font-mono text-[11px] font-semibold text-[#444655]">
                      {formatAgeRestriction(evt.ageRestriction)}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F3EDE7] font-mono text-[11px] font-semibold text-[#1D1B18]">
                      {formatEventPrice(evt.price)}
                    </span>
                  </div>

                  <Link href={`/events/${evt.id}`} className="block group">
                    <h2 className="font-display-serif text-3xl text-[#1D1B18] group-hover:text-[#0038C4] transition-colors">
                      {evt.title}
                    </h2>
                  </Link>

                  {evt.description && (
                    <p className="text-sm text-[#444655] max-w-2xl line-clamp-2">
                      {evt.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-mono text-[#444655]">
                    {evt.location?.trim() ? (
                      <a
                        href={buildGoogleMapsUrl(evt.location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open directions in Google Maps"
                        className="inline-flex items-center gap-1.5 text-[#0038C4] hover:underline font-semibold"
                      >
                        <MapPinIcon className="w-3.5 h-3.5 text-[#FD761A] shrink-0" />
                        <span>{evt.location}</span>
                        <ArrowUpRightIcon className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="w-3.5 h-3.5 text-[#FD761A]" />
                        <span>{evt.location}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <ClockIcon className="w-3.5 h-3.5 text-[#0038C4]" />
                      <span>Starts {formatEventStartTime(evt.startTime)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-[#747687]" />
                      <span>
                        Created {new Date(evt.createdAt).toLocaleDateString()}
                      </span>
                    </span>
                    <span className="font-semibold text-[#1D1B18]">
                      Capacity: {evt.capacity.toLocaleString()} guests
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    href={`/dashboard/gate?eventId=${evt.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white transition-colors"
                  >
                    <QrCodeIcon className="w-3.5 h-3.5" />
                    <span>Gate Check-In</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setGuardsEvent(evt)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5] transition-colors"
                  >
                    <ShieldCheckIcon className="w-3.5 h-3.5" />
                    <span>Guards</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(evt)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-[#D5CEC4] bg-white text-[#1D1B18] hover:bg-[#F9F2ED] transition-colors"
                  >
                    <EditIcon className="w-3.5 h-3.5" />
                    <span>Edit Event</span>
                  </button>

                  {evt.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={statusUpdatingId === evt.id}
                      onClick={() => handleStatusChange(evt, "PUBLISHED")}
                      className="px-4 py-2 text-xs font-bold rounded-full bg-[#00704C] hover:bg-[#005539] text-white transition-colors disabled:opacity-50"
                    >
                      {statusUpdatingId === evt.id ? "Publishing..." : "Publish"}
                    </button>
                  )}

                  {evt.status === "PUBLISHED" && (
                    <button
                      type="button"
                      disabled={statusUpdatingId === evt.id}
                      onClick={() => handleStatusChange(evt, "CLOSED")}
                      className="px-4 py-2 text-xs font-bold rounded-full border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors disabled:opacity-50"
                    >
                      {statusUpdatingId === evt.id
                        ? "Closing..."
                        : "Close Sign-ups"}
                    </button>
                  )}

                  {evt.status === "CLOSED" && (
                    <button
                      type="button"
                      disabled={statusUpdatingId === evt.id}
                      onClick={() => handleStatusChange(evt, "PUBLISHED")}
                      className="px-4 py-2 text-xs font-bold rounded-full border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#D1FAE5] transition-colors disabled:opacity-50"
                    >
                      {statusUpdatingId === evt.id ? "Reopening..." : "Reopen"}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={deletingId === evt.id || confirmDeleteId === evt.id}
                    onClick={() => setConfirmDeleteId(evt.id)}
                    aria-label={`Delete ${evt.title}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors disabled:opacity-50"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {confirmDeleteId === evt.id && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircleIcon className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#1D1B18]">
                        Permanently delete &ldquo;{evt.title}&rdquo;?
                      </p>
                      <p className="text-xs text-[#444655] mt-0.5">
                        This action removes the event listing, all issued
                        tickets, attendee RSVPs, and assigned Event Guards.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      disabled={deletingId === evt.id}
                      onClick={() => setConfirmDeleteId(null)}
                      className="flex-1 sm:flex-none px-4 py-2 rounded-full border border-[#D5CEC4] bg-white hover:bg-[#F9F2ED] text-[#1D1B18] text-xs font-semibold transition-colors"
                    >
                      Keep Event
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === evt.id}
                      onClick={() => void handleDeleteEvent(evt)}
                      className="flex-1 sm:flex-none px-5 py-2 rounded-full bg-[#EF4444] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                    >
                      {deletingId === evt.id
                        ? "Deleting..."
                        : "Yes, Delete Event"}
                    </button>
                  </div>
                </div>
              )}

              {/* Attendee Manifest */}
              <EventAttendees eventId={evt.id} capacity={evt.capacity} />
            </article>
          ))}

          <PaginationBar
            currentPage={safePage}
            totalItems={filteredEvents.length}
            pageSize={pageSize}
            pageSizeOptions={[5, 10, 20]}
            itemLabel="events"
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

      {/* Assigned Gate Guard Duties */}
      {assignedGateEvents.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-[#EAE5DE]">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#047857]">
              Event Guard Access
            </span>
            <h2 className="font-display-serif text-3xl text-[#1D1B18] mt-1">
              Assigned Gate Check-In Duties
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignedGateEvents.map((evt) => (
              <div
                key={evt.id}
                className="bg-white rounded-3xl border border-[#EAE5DE] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <EventStatusBadge status={evt.status} />
                    <span className="font-mono text-[11px] text-[#747687]">
                      Host: {evt.creatorEmail}
                    </span>
                  </div>
                  <h3 className="font-display-serif text-2xl text-[#1D1B18] truncate">
                    {evt.title}
                  </h3>
                  <p className="font-mono text-xs text-[#444655] truncate">
                    {evt.location}
                  </p>
                </div>

                <Link
                  href={`/dashboard/gate?eventId=${evt.id}`}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white text-xs font-bold transition-colors"
                >
                  <QrCodeIcon className="w-3.5 h-3.5" />
                  <span>Launch Gate Check-In</span>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {editingEvent && (
        <EditEventModal
          event={editingEvent}
          formData={editFormData}
          startDate={editStartDate}
          startTime={editStartTime}
          errors={editErrors}
          isUpdating={isUpdating}
          onChange={setEditFormData}
          onStartDateChange={setEditStartDate}
          onStartTimeChange={setEditStartTime}
          onClose={() => setEditingEvent(null)}
          onSave={handleSaveEdit}
        />
      )}

      {guardsEvent && (
        <EventGuardsModal
          eventId={guardsEvent.id}
          eventTitle={guardsEvent.title}
          onClose={() => setGuardsEvent(null)}
        />
      )}
    </div>
  );
}
