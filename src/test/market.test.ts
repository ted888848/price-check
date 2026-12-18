import { describe, expect, it, vi } from "vitest";

vi.mock("@/renderer/lib", () => ({ poeVersion: "2" }));
vi.mock("@/renderer/lib/APIdata", () => ({ APIStatic: [] }));

import { toDivineAmount } from "@/renderer/lib/market";

describe("toDivineAmount", () => {
  it("uses the direct chaos-to-exalted rate when converting chaos prices", () => {
    expect(toDivineAmount(2, "chaos", { chaos: 200, exalted: 40 }, 0.25)).toBeCloseTo(0.0125);
  });

  it("falls back to the divine-to-chaos rate when no direct rate is available", () => {
    expect(toDivineAmount(2, "chaos", { chaos: 200, exalted: 40 })).toBe(0.01);
  });
});
