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
          <span v-if="!isNil(result.price.divine)">
            {{ formatPrice(result.price.divine) }} D
            <template v-if="getEquivalentExalted(result.price.divine, divineToSecondaryCurrencies.exalted) !== null">
              (≈ {{ formatPrice(getEquivalentExalted(result.price.divine, divineToSecondaryCurrencies.exalted)) }} E)
            </template>
          </span>
          <span v-if="!isNil(result.price.chaos)">
            {{ formatPrice(result.price.chaos) }} C
            <template v-if="getEquivalentExalted(result.price.chaos, chaosToExaltedRate) !== null">
              (≈ {{ formatPrice(getEquivalentExalted(result.price.chaos, chaosToExaltedRate)) }} E)
            </template>
          </span>
          <span v-if="!isNil(result.price.exalted)">{{ formatPrice(result.price.exalted) }} E</span>
          <span v-if="!hasPrice(result.price)">&#x672A;&#x77E5;</span>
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

const visible = ref(false);
const results = ref<OcrResultWithPrice[]>([]);
const rankedPrices = computed(() =>
  [...new Set(results.value.map((result) => getHighestPrice(result.price)).filter((price): price is number => price !== null))].sort((a, b) => b - a),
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

function getPriceValues(price: OcrResultWithPrice["price"]) {
  return [
    getEquivalentExalted(price.divine, divineToSecondaryCurrencies.value.exalted),
    getEquivalentExalted(price.chaos, chaosToExaltedRate.value),
    price.exalted,
  ].filter((amount): amount is number => typeof amount === "number" && Number.isFinite(amount));
}

function getHighestPrice(price: OcrResultWithPrice["price"]) {
  const values = getPriceValues(price);
  return values.length > 0 ? Math.max(...values) : null;
}

function hasPrice(price: OcrResultWithPrice["price"]) {
  return getPriceValues(price).length > 0;
}

function getPriceRankClass(result: OcrResultWithPrice) {
  const highestPrice = getHighestPrice(result.price);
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
    results.value = nextResults.map((result) => {
      const { name, quantity } = getOcrQuantity(result.name);
      const itemMarketPrice = marketData.value ? getMarketPrice({ itemID: "", baseType: name }, marketData.value) : null;

      return {
        ...result,
        price: getOcrPrice(itemMarketPrice, quantity, undefined),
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
