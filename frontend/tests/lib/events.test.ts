import test from "node:test";
import assert from "node:assert/strict";

import type { EventResponse } from "../../lib/api/events.ts";
import {
  combineDateAndTime,
  formatEventDateParts,
  formatEventStartTime,
  sortEventsList,
  toDateTimeInputs,
} from "../../lib/helpers/events.ts";

function makeEvent(overrides: Partial<EventResponse>): EventResponse {
  return {
    id: 1,
    creatorId: 1,
    creatorEmail: "creator@openfest.com",
    title: "Gathering",
    description: "",
    addressfield1: "1 Park Rd",
    city: "Toronto",
    location: "1 Park Rd, Toronto",
    capacity: 100,
    ageRestriction: "ALL_AGES",
    price: 0,
    status: "PUBLISHED",
    createdAt: "2026-06-01T10:00:00",
    startTime: "2026-07-01T18:00:00",
    imageUrl: null,
    ...overrides,
  };
}

test("combineDateAndTime and toDateTimeInputs round-trip ISO local date-times", () => {
  const combined = combineDateAndTime("2026-08-15", "19:30");
  assert.equal(combined, "2026-08-15T19:30:00");
  assert.deepEqual(toDateTimeInputs(combined), {
    date: "2026-08-15",
    time: "19:30",
  });
  assert.deepEqual(toDateTimeInputs(null), { date: "", time: "" });
});

test("formatEventStartTime and formatEventDateParts handle valid and null dates", () => {
  assert.equal(formatEventStartTime(null), "Date & Time TBA");
  assert.equal(formatEventDateParts(null), null);

  const formatted = formatEventStartTime("2026-07-18T19:30:00");
  assert.ok(formatted.includes("2026"));

  const parts = formatEventDateParts("2026-07-18T19:30:00");
  assert.ok(parts !== null);
  assert.equal(parts.day, "18");
});

test("sortEventsList sorts by soonest, newest, price, and capacity", () => {
  const a = makeEvent({
    id: 1,
    price: 25,
    capacity: 50,
    createdAt: "2026-06-01T10:00:00",
    startTime: "2026-08-20T18:00:00",
  });
  const b = makeEvent({
    id: 2,
    price: 0,
    capacity: 300,
    createdAt: "2026-06-05T10:00:00",
    startTime: "2026-07-10T18:00:00",
  });
  const c = makeEvent({
    id: 3,
    price: 10,
    capacity: 150,
    createdAt: "2026-06-03T10:00:00",
    startTime: null,
  });

  assert.deepEqual(
    sortEventsList([a, b, c], "newest").map((e) => e.id),
    [2, 3, 1],
  );
  assert.deepEqual(
    sortEventsList([a, b, c], "soonest").map((e) => e.id),
    [2, 1, 3],
  );
  assert.deepEqual(
    sortEventsList([a, b, c], "price_asc").map((e) => e.id),
    [2, 3, 1],
  );
  assert.deepEqual(
    sortEventsList([a, b, c], "price_desc").map((e) => e.id),
    [1, 3, 2],
  );
  assert.deepEqual(
    sortEventsList([a, b, c], "capacity_desc").map((e) => e.id),
    [2, 3, 1],
  );
});
