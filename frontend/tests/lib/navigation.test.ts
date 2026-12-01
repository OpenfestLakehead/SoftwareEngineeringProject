import test from "node:test";
import assert from "node:assert/strict";

import {
  buildLoginHref,
  buildRegisterHref,
  sanitizeRedirectPath,
} from "../../lib/helpers/navigation.ts";

test("sanitizeRedirectPath accepts safe internal paths and rejects open redirects", () => {
  assert.equal(sanitizeRedirectPath("/events/42"), "/events/42");
  assert.equal(
    sanitizeRedirectPath("/dashboard/gate?eventId=5"),
    "/dashboard/gate?eventId=5",
  );
  assert.equal(sanitizeRedirectPath("https://evil.example.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("//evil.example.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/\\evil.example.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/login"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/register"), "/dashboard");
  assert.equal(sanitizeRedirectPath(null), "/dashboard");
});

test("buildLoginHref and buildRegisterHref encode safe next targets", () => {
  assert.equal(buildLoginHref("/events/12"), "/login?next=%2Fevents%2F12");
  assert.equal(
    buildRegisterHref("/dashboard/gate?eventId=3"),
    "/register?next=%2Fdashboard%2Fgate%3FeventId%3D3",
  );
  assert.equal(buildLoginHref("https://evil.example.com"), "/login");
  assert.equal(buildRegisterHref(undefined), "/register");
});
