import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  addMonths,
  contractPhase,
  daysUntil,
  formatMonth,
  istanbulToday,
  isDay,
  monthBounds,
  shiftMonth,
} from "../src/lib/dates.ts";

test("month bounds and shift stay on the calendar", () => {
  assert.deepEqual(monthBounds("2026-02"), { start: "2026-02-01", end: "2026-02-28" });
  assert.deepEqual(monthBounds("2024-02"), { start: "2024-02-01", end: "2024-02-29" });
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(formatMonth("2026-11"), "Kasım 2026");
});

test("day math ignores the clock timezone", () => {
  assert.equal(addDays("2026-11-14", 45), "2026-12-29");
  assert.equal(daysUntil("2026-11-14", "2026-11-28"), 14);
  assert.equal(daysUntil("2026-11-14", "2026-11-10"), -4);
  assert.equal(isDay("2026-02-29"), false);
  assert.equal(isDay("2024-02-29"), true);
});

test("adding months clamps the day to the target month", () => {
  assert.equal(addMonths("2026-11-28", 12), "2027-11-28");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2026-12-15", 2), "2027-02-15");
});

test("contract phase uses a 45 day window", () => {
  assert.equal(contractPhase("cancelled", "2026-12-01", "2026-11-14"), "cancelled");
  assert.equal(contractPhase("active", "2026-11-01", "2026-11-14"), "expired");
  assert.equal(contractPhase("active", "2026-11-28", "2026-11-14"), "ending");
  assert.equal(contractPhase("active", "2027-03-01", "2026-11-14"), "active");
});

test("Istanbul date rolls after 21:00 UTC", () => {
  assert.equal(istanbulToday(new Date("2026-11-14T20:30:00Z")), "2026-11-14");
  assert.equal(istanbulToday(new Date("2026-11-14T21:30:00Z")), "2026-11-15");
});
