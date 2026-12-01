import type { AgeRestriction, EventResponse } from "@/lib/api/events";

export type EventSortOption =
  | "newest"
  | "soonest"
  | "price_asc"
  | "price_desc"
  | "capacity_desc";

export const EVENT_SORT_OPTIONS: readonly {
  value: EventSortOption;
  label: string;
}[] = [
  { value: "newest", label: "Newest First" },
  { value: "soonest", label: "Soonest Upcoming" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "capacity_desc", label: "Highest Capacity" },
];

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

/**
 * Format an ISO LocalDateTime string into a readable date and start time.
 */
export function formatEventStartTime(startTime?: string | null): string {
  if (!startTime) {
    return "Date & Time TBA";
  }
  const parsed = new Date(startTime);
  if (Number.isNaN(parsed.getTime())) {
    return "Date & Time TBA";
  }
  const datePart = parsed.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} · ${timePart}`;
}

/**
 * Extract compact day, month/year, and time parts for stub/badge layouts.
 */
export function formatEventDateParts(startTime?: string | null): {
  day: string;
  monthYear: string;
  time: string;
} | null {
  if (!startTime) {
    return null;
  }
  const parsed = new Date(startTime);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return {
    day: String(parsed.getDate()),
    monthYear: parsed
      .toLocaleDateString(undefined, { month: "short", year: "2-digit" })
      .toUpperCase(),
    time: parsed.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

/**
 * Split an ISO datetime string into YYYY-MM-DD and HH:mm form input values.
 */
export function toDateTimeInputs(iso?: string | null): {
  date: string;
  time: string;
} {
  if (!iso) {
    return { date: "", time: "" };
  }
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso.trim());
  if (match) {
    return { date: match[1], time: match[2] };
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { date: "", time: "" };
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

/**
 * Combine YYYY-MM-DD date and HH:mm time into an ISO-8601 LocalDateTime string.
 */
export function combineDateAndTime(date: string, time: string): string {
  return `${date.trim()}T${time.trim()}:00`;
}

/**
 * Sort events consistently across Explore Events and Creator Dashboard.
 */
export function sortEventsList(
  events: EventResponse[],
  sort: EventSortOption,
): EventResponse[] {
  const copy = [...events];
  switch (sort) {
    case "soonest":
      return copy.sort((a, b) => {
        const ta = a.startTime ? Date.parse(a.startTime) : Number.POSITIVE_INFINITY;
        const tb = b.startTime ? Date.parse(b.startTime) : Number.POSITIVE_INFINITY;
        if (ta !== tb) {
          return ta - tb;
        }
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
    case "price_asc":
      return copy.sort((a, b) => Number(a.price) - Number(b.price));
    case "price_desc":
      return copy.sort((a, b) => Number(b.price) - Number(a.price));
    case "capacity_desc":
      return copy.sort((a, b) => b.capacity - a.capacity);
    case "newest":
    default:
      return copy.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      );
  }
}
