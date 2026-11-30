import { getCsrfToken } from "@/lib/api";
import {
  getBackendUrl,
  handleResponse,
  type EventResponse,
} from "@/lib/api/events";
import {
  UnauthorizedTicketAccessError,
  type TicketResponse,
} from "@/lib/api/tickets";

export interface EventGuardRecord {
  id: number;
  eventId: number;
  guardEmail: string;
  assignedAt: string;
}

export type GateCheckInOutcome =
  | "CHECKED_IN"
  | "ALREADY_CHECKED_IN"
  | "CANCELLED"
  | "INVALID_TICKET";

export interface GateCheckInResponse {
  outcome: GateCheckInOutcome;
  message: string;
  ticket: TicketResponse | null;
}

export async function getGateAccessibleEvents(): Promise<EventResponse[]> {
  const response = await fetch(`${getBackendUrl()}/api/events/gate-access`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  return handleResponse<EventResponse[]>(
    response,
    "Unable to load gate-accessible events",
  );
}

export async function getEventGuards(
  eventId: number,
): Promise<EventGuardRecord[]> {
  const response = await fetch(
    `${getBackendUrl()}/api/events/${eventId}/guards`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  return handleResponse<EventGuardRecord[]>(
    response,
    "Unable to load assigned event guards",
  );
}

export async function addEventGuard(
  eventId: number,
  email: string,
): Promise<EventGuardRecord> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${getBackendUrl()}/api/events/${eventId}/guards`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({ email }),
    },
  );

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  return handleResponse<EventGuardRecord>(
    response,
    "Unable to assign event guard",
  );
}

export async function removeEventGuard(
  eventId: number,
  guardId: number,
): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${getBackendUrl()}/api/events/${eventId}/guards/${guardId}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  if (!response.ok) {
    await handleResponse<unknown>(response, "Unable to remove event guard");
  }
}

export async function getEventTicketsForGate(
  eventId: number,
): Promise<TicketResponse[]> {
  const response = await fetch(
    `${getBackendUrl()}/api/tickets/event/${eventId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  return handleResponse<TicketResponse[]>(
    response,
    "Unable to load event attendees for check-in",
  );
}

export async function checkInTicket(
  eventId: number,
  ticketCode: string,
): Promise<GateCheckInResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${getBackendUrl()}/api/tickets/check-in`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ eventId, ticketCode }),
  });

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  if (response.status === 403) {
    throw new Error(
      "You do not have Event Guard permission for this gathering.",
    );
  }

  const data = (await response.json().catch(() => null)) as
    | Partial<GateCheckInResponse>
    | { message?: string }
    | null;

  if (data && "outcome" in data && data.outcome) {
    return {
      outcome: data.outcome,
      message: data.message || "Check-in processed",
      ticket: data.ticket ?? null,
    };
  }

  if (!response.ok) {
    throw new Error(
      (data && typeof data.message === "string" && data.message) ||
        `Check-in failed (${response.status})`,
    );
  }

  throw new Error("Unexpected check-in response format");
}
