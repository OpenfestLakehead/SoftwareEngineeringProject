import { getCsrfToken } from "../api";
import { UnauthorizedTicketAccessError } from "./tickets";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080";

export interface CheckoutResponse {
  orderId: number;
  checkoutUrl: string;
}

export async function createCheckout(
  eventId: number
): Promise<CheckoutResponse> {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_URL}/api/checkout/${eventId}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
    }
  );

  if (response.status === 401) {
    throw new UnauthorizedTicketAccessError();
  }

  if (!response.ok) {
    let errorMessage = `Failed to start checkout (${response.status})`;

    try {
      const data = await response.json();

      if (data?.message) {
        errorMessage = data.message;
      }
    } catch {
      // Fallback to status message
    }

    throw new Error(errorMessage);
  }

  return response.json();
}