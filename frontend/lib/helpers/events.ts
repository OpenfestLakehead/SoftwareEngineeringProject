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
 * Format an event price into "Free RSVP" or "$XX.XX CAD".
 */
export function formatEventPrice(price: number): string {
  return Number(price) === 0 ? "Free RSVP" : `$${Number(price).toFixed(2)} CAD`;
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
