import { getCsrfToken } from "../api";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080";

export interface PayoutInformation {
  configured: boolean;
  fullName?: string;
  interacEmail?: string;
  phoneNumber?: string;
  message?: string;
}

export interface PayoutPayload {
  fullName: string;
  interacEmail: string;
  phoneNumber: string;
}

export async function getPayoutInformation(): Promise<PayoutInformation> {
  const response = await fetch(`${API_URL}/api/creator/payout`, {
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to load payout information.");
  }

  return response.json();
}

export async function savePayoutInformation(
  information: PayoutPayload
): Promise<PayoutInformation> {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_URL}/api/creator/payout`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(information),
  });

  if (!response.ok) {
    let errorMessage = "Failed to save payout information.";

    try {
      const data = await response.json();

      if (data?.message) {
        errorMessage = data.message;
      }
    } catch {
      // Use the default error message
    }

    throw new Error(errorMessage);
  }

  return response.json();
}