import { getCsrfToken } from "@/lib/api";
import { getBackendUrl } from "@/lib/api/events";
import type { TicketResponse } from "@/lib/api/tickets";

export type OrderStatus = "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";

export interface CreateCheckoutSessionPayload {
  eventId: number;
  quantity: number;
}

export interface CheckoutSessionResponse {
  orderId: number;
  eventId: number;
  quantity: number;
  unitPriceCents: number;
  totalAmountCents: number;
  applicationFeeCents: number;
  currency: string;
  status: OrderStatus;
  free: boolean;
  checkoutUrl: string | null;
  stripeCheckoutSessionId: string | null;
  expiresAt: string | null;
  tickets: TicketResponse[];
}

export interface OrderStatusResponse {
  orderId: number;
  eventId: number;
  eventTitle: string;
  eventLocation: string;
  quantity: number;
  unitPriceCents: number;
  totalAmountCents: number;
  applicationFeeCents: number;
  currency: string;
  status: OrderStatus;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  createdAt: string;
  expiresAt: string | null;
  completedAt: string | null;
  tickets: TicketResponse[];
}

export class CheckoutAuthError extends Error {
  constructor(message = "Please sign in to purchase tickets.") {
    super(message);
    this.name = "CheckoutAuthError";
  }
}

export class CheckoutApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CheckoutApiError";
    this.status = status;
  }
}

async function parseCheckoutResponse<T>(
  response: Response,
  fallbackMessage: string,
): Promise<T> {
  if (response.status === 401) {
    throw new CheckoutAuthError();
  }

  if (!response.ok) {
    let errorMessage = `${fallbackMessage} (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.message === "string" && data.message.trim().length > 0) {
        errorMessage = data.message;
      }
    } catch {
      // Keep fallback message
    }
    throw new CheckoutApiError(errorMessage, response.status);
  }

  return response.json() as Promise<T>;
}

export async function createCheckoutSession(
  payload: CreateCheckoutSessionPayload,
): Promise<CheckoutSessionResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${getBackendUrl()}/api/checkout/sessions`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(payload),
  });

  return parseCheckoutResponse<CheckoutSessionResponse>(
    response,
    "Unable to start ticket checkout",
  );
}

export async function getOrderBySessionId(
  sessionId: string,
): Promise<OrderStatusResponse> {
  const encoded = encodeURIComponent(sessionId.trim());

  const response = await fetch(
    `${getBackendUrl()}/api/checkout/orders/by-session/${encoded}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  return parseCheckoutResponse<OrderStatusResponse>(
    response,
    "Unable to verify checkout order",
  );
}

export async function getOrderById(
  orderId: number,
): Promise<OrderStatusResponse> {
  const response = await fetch(
    `${getBackendUrl()}/api/checkout/orders/${orderId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  return parseCheckoutResponse<OrderStatusResponse>(
    response,
    "Unable to load order details",
  );
}

export async function cancelPendingOrder(
  orderId: number,
): Promise<OrderStatusResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${getBackendUrl()}/api/checkout/orders/${orderId}/cancel`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  return parseCheckoutResponse<OrderStatusResponse>(
    response,
    "Unable to release reservation",
  );
}
