import type { AgeRestriction } from "@/lib/api/events";

export const AGE_RESTRICTION_OPTIONS: readonly {
  value: AgeRestriction;
  label: string;
}[] = [
  { value: "ALL_AGES", label: "All Ages" },
  { value: "THIRTEEN_PLUS", label: "13+ Only" },
  { value: "EIGHTEEN_PLUS", label: "18+ Only" },
  { value: "TWENTY_ONE_PLUS", label: "21+ Only" },
];

/**
 * Format an AgeRestriction enum string into a user-facing label.
 */
export function formatAgeRestriction(age: string): string {
  switch (age) {
    case "ALL_AGES":
      return "All Ages";
    case "THIRTEEN_PLUS":
      return "13+";
    case "EIGHTEEN_PLUS":
      return "18+";
    case "TWENTY_ONE_PLUS":
      return "21+";
    default:
      return age;
  }
}

/**
 * Convert a dollar string or number (e.g. "25.50" or 25.5) into integer cents.
 */
export function dollarsToCents(dollars: string | number): number {
  const num = typeof dollars === "number" ? dollars : Number.parseFloat(dollars);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.round(num * 100);
}

/**
 * Convert integer cents into a fixed two-decimal dollar string (e.g. 2550 -> "25.50").
 */
export function centsToDollars(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return (safeCents / 100).toFixed(2);
}

/**
 * Format integer cents into a currency display string (e.g. "$25.50 CAD").
 */
export function formatCents(cents: number, currency = "CAD"): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return `$${(safeCents / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

/**
 * Format an event price in cents into "Free RSVP" or "$XX.XX CAD".
 */
export function formatEventPrice(priceCents: number): string {
  return Number(priceCents) === 0 ? "Free RSVP" : formatCents(Number(priceCents), "CAD");
}

/**
 * Build a safe Google Maps directions URL for an event location or venue address.
 */
export function buildGoogleMapsUrl(location: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location)}`;
}

/**
 * Format a deterministic alphanumeric Entry Pass reference from an RSVP ID.
 */
export function formatTicketRef(rsvpId: number): string {
  return `OF-RSVP-${String(rsvpId).padStart(4, "0")}`;
}
