import type { EventStatus } from "@/lib/api/events";
import type { TicketStatus } from "@/lib/api/tickets";

export function EventStatusBadge({ status }: { status: EventStatus }) {
  switch (status) {
    case "PUBLISHED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider uppercase bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          Published
        </span>
      );
    case "DRAFT":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider uppercase bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
          Draft
        </span>
      );
    case "CLOSED":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider uppercase bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
          Closed
        </span>
      );
    case "SOLD_OUT":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider uppercase bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
          Sold Out
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tracking-wider uppercase bg-[#F3EDE7] text-[#444655] border border-[#EAE5DE]">
          {status}
        </span>
      );
  }
}

export function TicketStatusBadge({
  status = "ACTIVE",
  eventStatus,
}: {
  status?: TicketStatus;
  eventStatus?: EventStatus;
}) {
  if (status === "CHECKED_IN") {
    return (
      <span
        data-testid="ticket-status-badge"
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
      >
        <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
        Checked-In
      </span>
    );
  }

  if (status === "CANCELLED") {
    return (
      <span
        data-testid="ticket-status-badge"
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
      >
        <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
        Cancelled
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        data-testid="ticket-status-badge"
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
      >
        <span className="w-2 h-2 rounded-full bg-[#10B981]" />
        Active Ticket
      </span>
      {eventStatus === "CLOSED" && (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#F3EDE7] text-[#444655] border border-[#EAE5DE]">
          Sign-ups Closed
        </span>
      )}
    </div>
  );
}
