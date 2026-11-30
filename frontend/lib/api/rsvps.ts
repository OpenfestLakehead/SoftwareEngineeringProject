import { getCsrfToken } from "@/lib/api";
import { getBackendUrl, handleResponse } from "@/lib/api/events";

export interface Reservation {
  rsvpId: number;
  eventId: number;
  eventTitle: string;
  attendeeEmail: string;
  ticketCode?: string | null;
  ticketStatus?: string | null;
  createdAt: string;
}

export interface CreateRsvpResponse {
  message: string;
  rsvpId: number;
  eventId: number;
}

export async function getMyRsvps(): Promise<Reservation[]> {
  const response = await fetch(`${getBackendUrl()}/api/events/my-rsvps`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new Error("Please sign in to view your entry passes.");
  }

  return handleResponse<Reservation[]>(
    response,
    "Unable to load your reservations",
  );
}

export async function getEventRsvps(eventId: number): Promise<Reservation[]> {
  const response = await fetch(`${getBackendUrl()}/api/events/${eventId}/rsvps`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("Only the event creator can view attendees.");
    }
    if (response.status === 401) {
      throw new Error("Please sign in to view attendees.");
    }
    return handleResponse<Reservation[]>(response, "Unable to load attendees");
  }

  return response.json() as Promise<Reservation[]>;
}

export async function createRsvp(eventId: number): Promise<CreateRsvpResponse> {
  const csrfToken = await getCsrfToken();

  const response = await fetch(`${getBackendUrl()}/api/events/${eventId}/rsvp`, {
    method: "POST",
    credentials: "include",
    headers: {
      [csrfToken.headerName]: csrfToken.token,
    },
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("Please sign in to reserve a spot for this gathering.");
    }
    if (response.status === 409) {
      throw new Error(
        "You have already reserved a pass, or this gathering is at capacity.",
      );
    }
    return handleResponse<CreateRsvpResponse>(
      response,
      "Unable to complete RSVP",
    );
  }

  return response.json() as Promise<CreateRsvpResponse>;
}
