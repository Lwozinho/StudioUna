import { describe, expect, it } from "vitest";
import {
  addMinutes,
  getBrazilDayRangeUtc,
  hasTimeOverlap,
} from "./date.js";

describe("date utilities", () => {
  it("computes UTC boundaries for a Brazil civil day", () => {
    const range = getBrazilDayRangeUtc("2026-12-03");
    expect(range.startsAt.toISOString()).toBe("2026-12-03T03:00:00.000Z");
    expect(range.endsAt.toISOString()).toBe("2026-12-04T02:59:59.999Z");
  });

  it("detects overlapping intervals and allows exact touching boundaries", () => {
    const start = new Date("2026-12-03T13:00:00.000Z");
    const first = { startsAt: start, endsAt: addMinutes(start, 90) };
    const overlapping = {
      startsAt: addMinutes(start, 60),
      endsAt: addMinutes(start, 120),
    };
    const touching = {
      startsAt: addMinutes(start, 90),
      endsAt: addMinutes(start, 150),
    };

    expect(hasTimeOverlap(first, overlapping)).toBe(true);
    expect(hasTimeOverlap(first, touching)).toBe(false);
  });
});
