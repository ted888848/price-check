import { describe, expect, it } from "vitest";
import { compareOcrLines } from "@/main/lib/ocrCoordinates";

describe("compareOcrLines", () => {
  it("positions each result at its OCR line center beside the region", () => {
    expect(
      compareOcrLines(
        [{ text: "Item name", centerY: 20 }],
        { x: 100, y: 200, width: 300, height: 50 },
        2,
        { x: 50, y: 100 },
      ),
    ).toEqual([{ name: "Item name", price: null, x: 362, y: 110 }]);
  });

  it("does not create results for blank OCR lines", () => {
    expect(compareOcrLines([{ text: "  ", centerY: 10 }], { x: 0, y: 0, width: 100, height: 40 }, 1, { x: 0, y: 0 })).toEqual([]);
  });
});
