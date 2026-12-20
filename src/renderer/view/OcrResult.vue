<template>
  <Transition name="ocr-fade">
    <div v-if="visible" class="pointer-events-none fixed inset-0 z-[1000]">
      <div v-if="error" class="fixed top-8 left-1/2 w-max max-w-[80vw] -translate-x-1/2 rounded-lg bg-black/75 p-4 text-red-300 shadow-xl">
        {{ error }}
      </div>
      <div v-else-if="!results.length" class="fixed top-8 left-1/2 w-max -translate-x-1/2 rounded-lg bg-black/75 p-4 text-white shadow-xl">
        沒有辨識到文字
      </div>
      <div
        v-for="(result, index) in results"
        :key="`${index}-${result.name}`"
        class="absolute flex w-max max-w-[40vw] -translate-y-1/2 items-center gap-3 rounded bg-black/75 px-3 py-1 text-white shadow-xl"
        :style="{ left: `${result.x}px`, top: `${result.y}px` }"
      >
        <div class="flex flex-wrap gap-x-3" :class="getPriceRankClass(result)">
          <span v-for="entry in result.priceEntries" :key="entry.currency">
            {{ formatPrice(entry.amount) }} {{ entry.currency }}
            <template v-if="entry.exaltedEquivalent !== null && entry.currency !== 'E'"> (≈ {{ formatPrice(entry.exaltedEquivalent) }} E) </template>
          </span>
          <span
            v-if="result.hasLargePriceDivergence"
            class="rounded border border-amber-300 bg-amber-400 px-1.5 py-0.5 text-xs font-semibold text-gray-900"
          >
            ⚠ 差異大
          </span>
          <span v-if="result.priceEntries.length === 0">&#x672A;&#x77E5;</span>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { isNil } from "lodash-es";
import { computed, onMounted, onUnmounted, ref } from "vue";
import IPC from "@/ipc";
import { getInjectedPriceCheckRates } from "../lib";
import { getMarketPrice, marketQueryOption } from "../lib/market";
import { getOcrQuantity, getOcrPrice } from "../lib/ocrPricing";

type OcrPriceEntry = {
  currency: "D" | "C" | "E";
  amount: number;
  exaltedEquivalent: number | null;
};
type OcrDisplayResult = OcrResultWithPrice & {
  priceEntries: OcrPriceEntry[];
  highestPriceInExalted: number | null;
  hasLargePriceDivergence: boolean;
};

const visible = ref(false);
const results = ref<OcrDisplayResult[]>([]);
const rankedPrices = computed(() =>
  [...new Set(results.value.map((result) => result.highestPriceInExalted).filter((price): price is number => price !== null))].sort((a, b) => b - a),
);
const error = ref("");
let hideTimer: ReturnType<typeof setTimeout> | undefined;
const priceFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 3 });
const { divineToSecondaryCurrencies, chaosToExaltedRate } = getInjectedPriceCheckRates();

function formatPrice(amount: number | null | undefined) {
  return typeof amount === "number" && Number.isFinite(amount) ? priceFormatter.format(amount) : "??";
}

function getEquivalentExalted(amount: number | null | undefined, rate: number | undefined | null) {
  if (isNil(amount) || typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return null;
  const equivalent = amount * rate;
  return Number.isFinite(equivalent) ? equivalent : null;
}

function getSortedPriceEntries(price: OcrResultWithPrice["price"]) {
  const entries: {
    currency: OcrPriceEntry["currency"];
    amount: number | null | undefined;
    exaltedEquivalent: number | null | undefined;
  }[] = [
    {
      currency: "D" as const,
      amount: price.divine,
      exaltedEquivalent: getEquivalentExalted(price.divine, divineToSecondaryCurrencies.value.exalted),
    },
    {
      currency: "C" as const,
      amount: price.chaos,
      exaltedEquivalent: getEquivalentExalted(price.chaos, chaosToExaltedRate.value),
    },
    {
      currency: "E" as const,
      amount: price.exalted,
      exaltedEquivalent: price.exalted,
    },
  ];

  return entries
    .filter(
      (entry): entry is OcrPriceEntry =>
        typeof entry.amount === "number" &&
        Number.isFinite(entry.amount) &&
        (entry.exaltedEquivalent === null || (typeof entry.exaltedEquivalent === "number" && Number.isFinite(entry.exaltedEquivalent))),
    )
    .sort((a, b) => {
      if (a.exaltedEquivalent === null) return b.exaltedEquivalent === null ? 0 : 1;
      if (b.exaltedEquivalent === null) return -1;
      return b.exaltedEquivalent - a.exaltedEquivalent;
    });
}

function getPriceRankClass(result: OcrDisplayResult) {
  const highestPrice = result.highestPriceInExalted;
  if (highestPrice === null) return undefined;
  const rank = rankedPrices.value.indexOf(highestPrice);
  if (rank === 0) return "text-red-700";
  if (rank === 1) return "text-orange-500";
  return "text-amber-300";
}

function show(message: () => void, displayDurationMs: number) {
  if (hideTimer) clearTimeout(hideTimer);
  message();
  visible.value = true;
  hideTimer = setTimeout(() => {
    visible.value = false;
    hideTimer = undefined;
  }, displayDurationMs);
}

const { data: marketData } = useQuery(marketQueryOption);

function handleResult(_: Electron.IpcRendererEvent, nextResults: OcrResult[], displayDurationMs: number) {
  show(() => {
    // oxlint-disable-next-line no-console
    console.log("OCR results:", nextResults);
    results.value = nextResults.map((result) => {
      const { name, quantity } = getOcrQuantity(result.name);
      const itemMarketPrice = marketData.value ? getMarketPrice({ itemID: "", baseType: name }, marketData.value) : null;
      const price = getOcrPrice(itemMarketPrice, quantity, undefined);
      const priceEntries = getSortedPriceEntries(price);
      const comparablePrices = priceEntries
        .map((entry) => entry.exaltedEquivalent)
        .filter((amount): amount is number => typeof amount === "number" && Number.isFinite(amount) && amount > 0);
      const [highestComparablePrice, secondComparablePrice] = comparablePrices;
      const hasLargePriceDivergence =
        highestComparablePrice !== undefined && secondComparablePrice !== undefined && highestComparablePrice >= secondComparablePrice * 1.2;

      return {
        ...result,
        price,
        priceEntries,
        highestPriceInExalted: priceEntries[0]?.exaltedEquivalent ?? null,
        hasLargePriceDivergence,
      };
    });
    error.value = "";
  }, displayDurationMs);
}

function handleError(_: Electron.IpcRendererEvent, message: string, displayDurationMs: number) {
  show(() => {
    results.value = [];
    error.value = message;
  }, displayDurationMs);
}

onMounted(() => {
  window.ipc.on(IPC.OCR_RESULT, handleResult);
  window.ipc.on(IPC.OCR_ERROR, handleError);
});

onUnmounted(() => {
  window.ipc.removeListener(IPC.OCR_RESULT, handleResult);
  window.ipc.removeListener(IPC.OCR_ERROR, handleError);
  if (hideTimer) clearTimeout(hideTimer);
});
</script>

<style scoped>
.ocr-fade-enter-active,
.ocr-fade-leave-active {
  transition: opacity 400ms ease;
}

.ocr-fade-enter-from,
.ocr-fade-leave-to {
  opacity: 0;
}
</style>
