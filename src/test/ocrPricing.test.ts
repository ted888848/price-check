import { describe, expect, it } from "vitest";
import { getOcrPrice, getOcrQuantity } from "@/renderer/lib/ocrPricing";

describe("getOcrQuantity", () => {
  it("extracts a stack count without truncating names containing x", () => {
    expect(getOcrQuantity("1000 x Exalted Orb")).toEqual({ name: "Exalted Orb", quantity: 1000 });
    expect(getOcrQuantity("Orb of Annulment")).toEqual({ name: "Orb of Annulment", quantity: 1 });
  });
});

describe("getOcrPrice", () => {
  it("scales D, C and E prices and calculates D/C equivalents", () => {
    expect(
      getOcrPrice(
        {
          divine: { amount: 2, timestamp: null, volume_traded: null, quote_volume_traded: null },
          chaos: { amount: 100, timestamp: null, volume_traded: null, quote_volume_traded: null },
          exalted: { amount: 20, timestamp: null, volume_traded: null, quote_volume_traded: null },
        },
        3,
        150,
      ),
    ).toEqual({
      divine: 6,
      chaos: 300,
      exalted: 60,
      divineEquivalentInChaos: 900,
      chaosEquivalentInDivine: 2,
    });
  });

  it("keeps unavailable prices and equivalents null", () => {
    expect(getOcrPrice(null, 1, null)).toEqual({
      divine: null,
      chaos: null,
      exalted: null,
      divineEquivalentInChaos: null,
      chaosEquivalentInDivine: null,
    });
  });
});
