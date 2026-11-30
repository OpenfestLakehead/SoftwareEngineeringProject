import test from "node:test";
import assert from "node:assert/strict";

import {
  centsToDollars,
  dollarsToCents,
  formatCents,
  formatEventPrice,
} from "../../lib/helpers/events.ts";

test("dollarsToCents converts decimal strings and numbers accurately without float drift", () => {
  assert.equal(dollarsToCents("19.99"), 1999);
  assert.equal(dollarsToCents("25.5"), 2550);
  assert.equal(dollarsToCents(12.34), 1234);
  assert.equal(dollarsToCents("0.00"), 0);
  assert.equal(dollarsToCents("-5"), 0);
  assert.equal(dollarsToCents("abc"), 0);
});

test("centsToDollars and formatCents format CAD amounts cleanly", () => {
  assert.equal(centsToDollars(2550), "25.50");
  assert.equal(centsToDollars(0), "0.00");
  assert.equal(formatCents(2550, "cad"), "$25.50 CAD");
  assert.equal(formatEventPrice(0), "Free RSVP");
  assert.equal(formatEventPrice(1500), "$15.00 CAD");
});
