import type { TMarketItemRate } from "./market";

export function getOcrQuantity(text: string) {
  const quantityMatch = text.match(/(\d+(?:,\d+)*)\s+[x×]\s*(.*)/i);
  if (!quantityMatch || quantityMatch.index === undefined) return { name: text.trim(), quantity: 1 };

  const quantity = Number(quantityMatch[1].replace(/,/g, ""));
  return {
    name: quantityMatch[2].trim(),
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
  };
}

function scalePrice(amount: number | null | undefined, quantity: number): number | null {
  return typeof amount === "number" && Number.isFinite(amount) ? amount * quantity : null;
}

export function getOcrPrice(
  marketPrice: TMarketItemRate | null,
  quantity: number,
  divineToChaosRate: number | null | undefined,
): OcrResultWithPrice["price"] {
  const divine = scalePrice(marketPrice?.divine?.amount, quantity);
  const chaos = scalePrice(marketPrice?.chaos?.amount, quantity);
  const exalted = scalePrice(marketPrice?.exalted?.amount, quantity);
  const validRate = typeof divineToChaosRate === "number" && Number.isFinite(divineToChaosRate) && divineToChaosRate > 0;

  return {
    divine,
    chaos,
    exalted,
    divineEquivalentInChaos: divine !== null && validRate ? divine * divineToChaosRate : null,
    chaosEquivalentInDivine: chaos !== null && validRate ? chaos / divineToChaosRate : null,
  };
}
